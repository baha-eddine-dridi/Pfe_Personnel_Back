import { IQueryHandler, QueryHandler } from "@nestjs/cqrs"
import { InjectModel } from "@nestjs/mongoose"
import { Model, PipelineStage, Types } from "mongoose"

import { User as UserDocument } from "../../../../../database/mongodb/models/user"
import { GetSelfProfileQuery } from "./get-self-profile.query"

@QueryHandler(GetSelfProfileQuery)
export class GetSelfProfileHandler implements IQueryHandler<GetSelfProfileQuery> {
  constructor(
    @InjectModel(UserDocument.name)
    private readonly userModel: Model<UserDocument>,
  ) {}

  async execute(query: GetSelfProfileQuery) {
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
        $project: {
          _id: 0,
          avatarUrl: "$avatar",
          email: 1,
          fullName: 1,
          id: { $toString: "$_id" },
          role: 1,
          status: 1,
        },
      },
    ]
  }
}
