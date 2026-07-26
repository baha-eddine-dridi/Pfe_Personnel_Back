import { IQueryHandler, QueryHandler } from "@nestjs/cqrs"
import { InjectModel } from "@nestjs/mongoose"
import { Model, PipelineStage, Types } from "mongoose"

import { User as UserDocument } from "../../../../../database/mongodb/models/user"
import { GetUserByIdQuery } from "./get-user-by-id.query"

@QueryHandler(GetUserByIdQuery)
export class GetUserByIdHandler implements IQueryHandler<GetUserByIdQuery> {
  constructor(
    @InjectModel(UserDocument.name)
    private readonly userModel: Model<UserDocument>,
  ) {}

  async execute(query: GetUserByIdQuery) {
    const results = await this.userModel.aggregate(
      this.buildPipeline(query.userId),
    )
    return results[0] ?? null
  }

  private buildPipeline(userId: string): PipelineStage[] {
    return [
      {
        $match: {
          _id: new Types.ObjectId(userId),
          deletedAt: { $exists: false },
        },
      },
      {
        $lookup: {
          as: "subscriptions",
          from: "subscriptions",
          let: { userId: "$_id" },
          pipeline: [
            {
              $match: {
                $expr: { $eq: ["$student", "$$userId"] },
                deletedAt: { $exists: false },
              },
            },
            {
              $project: {
                _id: 1,
                course: 1,
                createdAt: 1,
                subscriptionType: 1,
              },
            },
          ],
        },
      },
      {
        $lookup: {
          as: "enrollments",
          from: "enrollments",
          let: { userId: "$_id" },
          pipeline: [
            {
              $match: {
                $expr: { $eq: ["$student", "$$userId"] },
                deletedAt: { $exists: false },
              },
            },
            { $project: { _id: 1, cohort: 1, enrolledAt: 1, score: 1 } },
          ],
        },
      },
      {
        $project: {
          _id: 0,
          avatar: 1,
          createdAt: 1,
          email: 1,
          enrollments: 1,
          fullName: 1,
          provider: 1,
          role: 1,
          status: 1,
          subscriptions: 1,
          updatedAt: 1,
          userId: { $toString: "$_id" },
        },
      },
    ]
  }
}
