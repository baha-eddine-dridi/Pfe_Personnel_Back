import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
} from "@nestjs/common"
import { InjectConnection } from "@nestjs/mongoose"
import { Connection, Types } from "mongoose"

const round = (value: unknown, digits = 3) => {
  const numberValue = Number(value ?? 0)
  if (!Number.isFinite(numberValue)) return 0
  return Number(numberValue.toFixed(digits))
}

const toObjectId = (id: string) => {
  if (!Types.ObjectId.isValid(id)) {
    throw new BadRequestException("Invalid userId")
  }
  return new Types.ObjectId(id)
}

@Injectable()
export class AiAdminMonitoringService {
  constructor(@InjectConnection() private readonly connection: Connection) {}

  async getCreditTransactions(limit = 50, userObjectId?: Types.ObjectId) {
    const safeLimit = Math.min(Math.max(Number(limit) || 50, 1), 100)
    const match = userObjectId ? { userId: userObjectId } : {}

    const rows = await this.collection("ai_credit_transactions")
      .aggregate([
        { $match: match },
        { $sort: { createdAt: -1 } },
        { $limit: safeLimit },
        {
          $lookup: {
            as: "userDoc",
            foreignField: "_id",
            from: "users",
            localField: "userId",
          },
        },
        { $set: { userDoc: { $arrayElemAt: ["$userDoc", 0] } } },
        {
          $project: {
            _id: 0,
            amount: { $ifNull: ["$amount", 0] },
            balanceAfter: { $ifNull: ["$balanceAfter", 0] },
            balanceBefore: { $ifNull: ["$balanceBefore", 0] },
            createdAt: 1,
            messageId: { $toString: "$messageId" },
            reason: 1,
            subscriptionId: { $toString: "$subscriptionId" },
            transactionId: { $toString: "$_id" },
            type: 1,
            user: {
              avatar: "$userDoc.avatar",
              email: "$userDoc.email",
              fullName: "$userDoc.fullName",
              userId: { $toString: "$userDoc._id" },
            },
            userId: { $toString: "$userId" },
          },
        },
      ])
      .toArray()

    return rows.map((row) => ({
      ...row,
      amount: round(row.amount),
      balanceAfter: round(row.balanceAfter),
      balanceBefore: round(row.balanceBefore),
    }))
  }

  async getGlobalUsage() {
    const [
      usageStats,
      interactionStats,
      subscriptionStats,
      todayStats,
      topUsers,
      recentTransactions,
    ] = await Promise.all([
      this.getUsageStats(),
      this.getInteractionStats(),
      this.getSubscriptionStats(),
      this.getTodayCreditStats(),
      this.getTopUsers(),
      this.getCreditTransactions(10),
    ])

    return {
      interactions: interactionStats,
      recentTransactions,
      subscriptions: subscriptionStats,
      summary: {
        averageActualCost: usageStats.averageActualCost,
        todayCreditsUsed: todayStats.todayCreditsUsed,
        totalActualCost: usageStats.totalActualCost,
        totalEstimatedCost: usageStats.totalEstimatedCost,
        totalInputTokens: usageStats.totalInputTokens,
        totalOutputTokens: usageStats.totalOutputTokens,
        totalRequests: usageStats.totalRequests,
        totalTokens: usageStats.totalInputTokens + usageStats.totalOutputTokens,
      },
      topUsers,
    }
  }

  async getUserUsage(userId: string) {
    const userObjectId = toObjectId(userId)
    const [
      userRows,
      usageRows,
      interactionRows,
      subscription,
      transactions,
      recentUsage,
    ] = await Promise.all([
      this.collection("users")
        .aggregate([
          { $match: { _id: userObjectId } },
          {
            $project: {
              _id: 0,
              avatar: 1,
              email: 1,
              fullName: 1,
              role: 1,
              status: 1,
              userId: { $toString: "$_id" },
            },
          },
        ])
        .toArray(),
      this.collection("ai_usage")
        .aggregate([
          { $match: { userId: userObjectId } },
          {
            $group: {
              _id: null,
              averageActualCost: { $avg: { $ifNull: ["$actualCost", 0] } },
              totalActualCost: { $sum: { $ifNull: ["$actualCost", 0] } },
              totalEstimatedCost: { $sum: { $ifNull: ["$estimatedCost", 0] } },
              totalInputTokens: { $sum: { $ifNull: ["$inputTokens", 0] } },
              totalOutputTokens: { $sum: { $ifNull: ["$outputTokens", 0] } },
              totalRequests: { $sum: 1 },
            },
          },
        ])
        .toArray(),
      this.collection("aiInteractions")
        .aggregate([
          { $match: { user: userObjectId } },
          { $group: { _id: "$status", count: { $sum: 1 } } },
        ])
        .toArray(),
      this.collection("ai_subscriptions").findOne({
        status: "active",
        userId: userObjectId,
      }),
      this.getCreditTransactions(20, userObjectId),
      this.collection("ai_usage")
        .aggregate([
          { $match: { userId: userObjectId } },
          { $sort: { createdAt: -1 } },
          { $limit: 10 },
          {
            $project: {
              _id: 0,
              actualCost: { $ifNull: ["$actualCost", 0] },
              conversationId: { $toString: "$conversationId" },
              costDifference: { $ifNull: ["$costDifference", 0] },
              createdAt: 1,
              estimatedCost: { $ifNull: ["$estimatedCost", 0] },
              inputTokens: { $ifNull: ["$inputTokens", 0] },
              lessonId: { $toString: "$lessonId" },
              messageId: { $toString: "$messageId" },
              model: 1,
              outputTokens: { $ifNull: ["$outputTokens", 0] },
              usageId: { $toString: "$_id" },
            },
          },
        ])
        .toArray(),
    ])

    const usage = usageRows[0] ?? {}
    const interactions = this.normalizeInteractionStats(interactionRows)

    return {
      interactions,
      recentTransactions: transactions,
      recentUsage: recentUsage.map((item) => ({
        ...item,
        actualCost: round(item.actualCost),
        costDifference: round(item.costDifference),
        estimatedCost: round(item.estimatedCost),
      })),
      subscription: subscription
        ? {
            billingCycleEnd: subscription.billingCycleEnd ?? null,
            billingCycleStart: subscription.billingCycleStart ?? null,
            creditsRemaining: round(subscription.creditsRemaining),
            creditsUsed: round(subscription.creditsUsed),
            monthlyCredits: round(subscription.monthlyCredits),
            plan: subscription.plan ?? "unknown",
            renewalDate: subscription.renewalDate ?? null,
            status: subscription.status ?? "unknown",
            subscriptionId: String(subscription._id),
          }
        : null,
      summary: {
        averageActualCost: round(usage.averageActualCost),
        totalActualCost: round(usage.totalActualCost),
        totalEstimatedCost: round(usage.totalEstimatedCost),
        totalInputTokens: Number(usage.totalInputTokens ?? 0),
        totalOutputTokens: Number(usage.totalOutputTokens ?? 0),
        totalRequests: Number(usage.totalRequests ?? 0),
        totalTokens:
          Number(usage.totalInputTokens ?? 0) +
          Number(usage.totalOutputTokens ?? 0),
      },
      user: userRows[0] ?? {
        avatar: "",
        email: "",
        fullName: "Utilisateur inconnu",
        role: "",
        status: "",
        userId,
      },
    }
  }

  private collection(name: string) {
    const db = this.connection.db
    if (!db) {
      throw new InternalServerErrorException("MongoDB connection is not ready")
    }
    return db.collection(name)
  }

  private async getInteractionStats() {
    const rows = await this.collection("aiInteractions")
      .aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }])
      .toArray()

    return this.normalizeInteractionStats(rows)
  }

  private async getSubscriptionStats() {
    const rows = await this.collection("ai_subscriptions")
      .aggregate([
        { $match: { status: "active" } },
        {
          $group: {
            _id: "$plan",
            creditsRemaining: { $sum: { $ifNull: ["$creditsRemaining", 0] } },
            creditsUsed: { $sum: { $ifNull: ["$creditsUsed", 0] } },
            users: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ])
      .toArray()

    return rows.map((row) => ({
      creditsRemaining: round(row.creditsRemaining),
      creditsUsed: round(row.creditsUsed),
      plan: row._id ?? "unknown",
      users: Number(row.users ?? 0),
    }))
  }

  private async getTodayCreditStats() {
    const now = new Date()
    const start = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
    )
    const end = new Date(start)
    end.setUTCDate(end.getUTCDate() + 1)

    const rows = await this.collection("ai_credit_transactions")
      .aggregate([
        { $match: { createdAt: { $gte: start, $lt: end }, type: "deduction" } },
        {
          $group: {
            _id: null,
            todayCreditsUsed: { $sum: { $ifNull: ["$amount", 0] } },
          },
        },
      ])
      .toArray()

    return { todayCreditsUsed: round(rows[0]?.todayCreditsUsed) }
  }

  private async getTopUsers() {
    const rows = await this.collection("ai_usage")
      .aggregate([
        {
          $group: {
            _id: "$userId",
            totalActualCost: { $sum: { $ifNull: ["$actualCost", 0] } },
            totalInputTokens: { $sum: { $ifNull: ["$inputTokens", 0] } },
            totalOutputTokens: { $sum: { $ifNull: ["$outputTokens", 0] } },
            totalRequests: { $sum: 1 },
          },
        },
        { $sort: { totalActualCost: -1 } },
        { $limit: 8 },
        {
          $lookup: {
            as: "userDoc",
            foreignField: "_id",
            from: "users",
            localField: "_id",
          },
        },
        {
          $lookup: {
            as: "subscriptions",
            foreignField: "userId",
            from: "ai_subscriptions",
            localField: "_id",
          },
        },
        {
          $set: {
            subscription: { $arrayElemAt: ["$subscriptions", 0] },
            userDoc: { $arrayElemAt: ["$userDoc", 0] },
          },
        },
        {
          $project: {
            _id: 0,
            avatar: "$userDoc.avatar",
            email: "$userDoc.email",
            fullName: "$userDoc.fullName",
            plan: "$subscription.plan",
            totalActualCost: 1,
            totalInputTokens: 1,
            totalOutputTokens: 1,
            totalRequests: 1,
            userId: { $toString: "$_id" },
          },
        },
      ])
      .toArray()

    return rows.map((row) => ({
      ...row,
      email: row.email ?? "",
      fullName: row.fullName ?? "Utilisateur inconnu",
      plan: row.plan ?? "unknown",
      totalActualCost: round(row.totalActualCost),
    }))
  }

  private async getUsageStats() {
    const rows = await this.collection("ai_usage")
      .aggregate([
        {
          $group: {
            _id: null,
            averageActualCost: { $avg: { $ifNull: ["$actualCost", 0] } },
            totalActualCost: { $sum: { $ifNull: ["$actualCost", 0] } },
            totalEstimatedCost: { $sum: { $ifNull: ["$estimatedCost", 0] } },
            totalInputTokens: { $sum: { $ifNull: ["$inputTokens", 0] } },
            totalOutputTokens: { $sum: { $ifNull: ["$outputTokens", 0] } },
            totalRequests: { $sum: 1 },
          },
        },
      ])
      .toArray()

    const stats = rows[0] ?? {}
    return {
      averageActualCost: round(stats.averageActualCost),
      totalActualCost: round(stats.totalActualCost),
      totalEstimatedCost: round(stats.totalEstimatedCost),
      totalInputTokens: Number(stats.totalInputTokens ?? 0),
      totalOutputTokens: Number(stats.totalOutputTokens ?? 0),
      totalRequests: Number(stats.totalRequests ?? 0),
    }
  }

  private normalizeInteractionStats(
    rows: Array<{ _id?: string; count?: number }>,
  ) {
    const stats = { completed: 0, error: 0, invalidJson: 0, total: 0 }
    for (const row of rows) {
      const count = Number(row.count ?? 0)
      stats.total += count
      if (row._id === "completed") stats.completed += count
      else if (row._id === "invalid_json") stats.invalidJson += count
      else if (row._id === "error") stats.error += count
    }
    return stats
  }
}
