import { BadRequestException } from "@nestjs/common"
import { Types } from "mongoose"

import { AiAdminMonitoringService } from "./ai-admin-monitoring.service"

class FakeCollection {
  constructor(
    private readonly aggregateRows: any[] = [],
    private readonly one: any = null,
  ) {}

  aggregate() {
    return new FakeCursor(this.aggregateRows)
  }

  findOne() {
    return Promise.resolve(this.one)
  }
}

class FakeCursor {
  constructor(private readonly rows: any[]) {}
  toArray() {
    return Promise.resolve(this.rows)
  }
}

describe("AiAdminMonitoringService", () => {
  it("rejects invalid user id for per-user usage", async () => {
    const service = new AiAdminMonitoringService({
      db: { collection: jest.fn() },
    } as any)

    await expect(service.getUserUsage("not-an-id")).rejects.toBeInstanceOf(
      BadRequestException,
    )
  })

  it("returns normalized user usage with subscription and rounded costs", async () => {
    const userId = new Types.ObjectId()
    const collection = jest.fn((name: string) => {
      if (name === "users") {
        return new FakeCollection([
          {
            email: "s@test.com",
            fullName: "Student",
            userId: userId.toString(),
          },
        ])
      }
      if (name === "ai_usage") {
        return new FakeCollection([
          {
            averageActualCost: 3.49382,
            totalActualCost: 6.98765,
            totalEstimatedCost: 5.12345,
            totalInputTokens: 1000,
            totalOutputTokens: 500,
            totalRequests: 2,
          },
        ])
      }
      if (name === "aiInteractions") {
        return new FakeCollection([
          { _id: "completed", count: 2 },
          { _id: "error", count: 1 },
        ])
      }
      if (name === "ai_subscriptions") {
        return new FakeCollection([], {
          _id: new Types.ObjectId(),
          creditsRemaining: 4990.55555,
          creditsUsed: 9.44444,
          monthlyCredits: 5000,
          plan: "pro",
          status: "active",
        })
      }
      if (name === "ai_credit_transactions") {
        return new FakeCollection([
          {
            amount: 3.45678,
            balanceAfter: 96.54321,
            balanceBefore: 100,
            transactionId: new Types.ObjectId().toString(),
            type: "deduction",
            userId: userId.toString(),
          },
        ])
      }
      return new FakeCollection([])
    })
    const service = new AiAdminMonitoringService({ db: { collection } } as any)

    const result = await service.getUserUsage(userId.toString())

    expect(result.user.fullName).toBe("Student")
    expect(result.summary).toMatchObject({
      averageActualCost: 3.494,
      totalActualCost: 6.988,
      totalRequests: 2,
      totalTokens: 1500,
    })
    expect(result.interactions).toEqual({
      completed: 2,
      error: 1,
      invalidJson: 0,
      total: 3,
    })
    expect(result.subscription).toMatchObject({
      creditsRemaining: 4990.556,
      creditsUsed: 9.444,
      plan: "pro",
    })
    expect(result.recentTransactions[0]).toMatchObject({
      amount: 3.457,
      balanceAfter: 96.543,
    })
  })
})
