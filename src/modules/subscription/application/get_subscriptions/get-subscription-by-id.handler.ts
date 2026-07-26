import { IQueryHandler, QueryHandler } from "@nestjs/cqrs"
import { InjectModel } from "@nestjs/mongoose"
import { Model, PipelineStage, Types } from "mongoose"

import { Subscription as SubscriptionDocument } from "../../../../../database/mongodb/models/subscription"
import { GetSubscriptionByIdQuery } from "./get-subscription-by-id.query"

@QueryHandler(GetSubscriptionByIdQuery)
export class GetSubscriptionByIdHandler implements IQueryHandler<GetSubscriptionByIdQuery> {
  constructor(
    @InjectModel(SubscriptionDocument.name)
    private readonly subscriptionModel: Model<SubscriptionDocument>,
  ) {}

  async execute(query: GetSubscriptionByIdQuery) {
    const results = await this.subscriptionModel.aggregate(
      this.buildPipeline(query.subscriptionId),
    )
    return results[0] ?? null
  }

  private buildPipeline(subscriptionId: string): PipelineStage[] {
    return [
      {
        $match: {
          _id: new Types.ObjectId(subscriptionId),
          deletedAt: { $exists: false },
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
          course: 1,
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
          student: 1,
          subscriptionId: { $toString: "$_id" },
          subscriptionType: 1,
          updatedAt: 1,
        },
      },
    ]
  }
}
