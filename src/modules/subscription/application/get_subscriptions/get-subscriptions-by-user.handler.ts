import { IQueryHandler, QueryHandler } from "@nestjs/cqrs"
import { InjectModel } from "@nestjs/mongoose"
import { Model, PipelineStage, Types } from "mongoose"

import { Subscription as SubscriptionDocument } from "../../../../../database/mongodb/models/subscription"
import { GetSubscriptionsByUserQuery } from "./get-subscriptions-by-user.query"

@QueryHandler(GetSubscriptionsByUserQuery)
export class GetSubscriptionsByUserHandler implements IQueryHandler<GetSubscriptionsByUserQuery> {
  constructor(
    @InjectModel(SubscriptionDocument.name)
    private readonly subscriptionModel: Model<SubscriptionDocument>,
  ) {}

  async execute(query: GetSubscriptionsByUserQuery) {
    return this.subscriptionModel.aggregate(this.buildPipeline(query.userId))
  }

  private buildPipeline(userId: string): PipelineStage[] {
    return [
      {
        $match: {
          deletedAt: { $exists: false },
          student: new Types.ObjectId(userId),
        },
      },
      {
        $lookup: {
          as: "bankTransfers",
          from: "bank_transfers",
          let: { subscriptionId: "$_id" },
          pipeline: [
            {
              $match: {
                $expr: { $eq: ["$subscription", "$$subscriptionId"] },
                deletedAt: { $exists: false },
              },
            },
            {
              $project: {
                _id: 1,
                bankTransferDocumentURL: 1,
                reviewedAt: 1,
                status: 1,
                submittedAt: 1,
              },
            },
          ],
        },
      },
      {
        $lookup: {
          as: "vouchers",
          from: "vouchers",
          let: { subscriptionId: "$_id" },
          pipeline: [
            {
              $match: {
                $expr: { $eq: ["$subscription", "$$subscriptionId"] },
              },
            },
            {
              $project: {
                _id: 1,
                code: 1,
                status: 1,
              },
            },
            { $limit: 1 },
          ],
        },
      },
      {
        $lookup: {
          as: "courseDoc",
          foreignField: "_id",
          from: "courses",
          localField: "course",
        },
      },
      { $unwind: { path: "$courseDoc", preserveNullAndEmptyArrays: true } },
      {
        $lookup: {
          as: "planDoc",
          foreignField: "_id",
          from: "plans",
          localField: "plan",
        },
      },
      { $unwind: { path: "$planDoc", preserveNullAndEmptyArrays: true } },
      {
        $project: {
          _id: 0,
          bankTransfers: 1,
          course: {
            _id: { $toString: "$course" },
            coverURL: "$courseDoc.coverURL",
            lessonsCount: { $ifNull: ["$courseDoc.lessonsCount", 0] },
            modulesCount: { $ifNull: ["$courseDoc.modulesCount", 0] },
            title: { $ifNull: ["$courseDoc.title", "Cours inconnu"] },
          },
          createdAt: 1,
          plan: {
            aiDailyCredits: "$planDoc.aiDailyCredits",
            aiMaxOutputTokens: "$planDoc.aiMaxOutputTokens",
            aiMonthlyCredits: "$planDoc.aiMonthlyCredits",
            aiQuestionsPerLesson: "$planDoc.aiQuestionsPerLesson",
            code: "$planDoc.code",
            name: "$planDoc.name",
            planId: { $toString: "$planDoc._id" },
            price: "$planDoc.price",
          },
          student: { $toString: "$student" },
          subscriptionId: { $toString: "$_id" },
          subscriptionType: 1,
          updatedAt: 1,
          voucherStatus: {
            $ifNull: [{ $arrayElemAt: ["$vouchers.status", 0] }, null],
          },
        },
      },
    ]
  }
}
