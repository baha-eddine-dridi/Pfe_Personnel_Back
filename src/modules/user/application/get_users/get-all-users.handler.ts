import { IQueryHandler, QueryHandler } from "@nestjs/cqrs"
import { InjectModel } from "@nestjs/mongoose"
import { Model, PipelineStage } from "mongoose"

import { User as UserDocument } from "../../../../../database/mongodb/models/user"
import { GetAllUsersQuery } from "./get-all-users.query"

@QueryHandler(GetAllUsersQuery)
export class GetAllUsersHandler implements IQueryHandler<GetAllUsersQuery> {
  constructor(
    @InjectModel(UserDocument.name)
    private readonly userModel: Model<UserDocument>,
  ) {}

  async execute(query: GetAllUsersQuery) {
    const { page, pageSize, role, search, status } = query
    const skip = (page - 1) * pageSize

    const matchStage = this.buildMatchStage(role, status, search)

    const [countResult, items] = await Promise.all([
      this.userModel.aggregate([matchStage, { $count: "total" }]),
      this.userModel.aggregate([
        matchStage,
        { $sort: { createdAt: -1 } },
        { $skip: skip },
        { $limit: pageSize },
        {
          $project: {
            _id: 0,
            avatarUrl: "$avatar",
            createdAt: 1,
            email: 1,
            fullName: 1,
            id: { $toString: "$_id" },
            role: 1,
            status: 1,
            updatedAt: 1,
          },
        },
      ]),
    ])

    const total = countResult[0]?.total ?? 0

    return { items, page, pageSize, total }
  }

  private buildMatchStage(
    role?: string,
    status?: string,
    search?: string,
  ): PipelineStage {
    const conditions: Record<string, unknown> = {
      deletedAt: { $exists: false },
    }

    if (role) {
      conditions.role = role
    }

    if (status) {
      conditions.status = status
    }

    if (search) {
      conditions.$or = [
        { fullName: { $options: "i", $regex: search } },
        { email: { $options: "i", $regex: search } },
      ]
    }

    return { $match: conditions }
  }
}
