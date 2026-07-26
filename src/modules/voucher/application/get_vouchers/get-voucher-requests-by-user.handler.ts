import { IQueryHandler, QueryHandler } from "@nestjs/cqrs"
import { InjectModel } from "@nestjs/mongoose"
import { Model, PipelineStage, Types } from "mongoose"

import { VoucherRequest as VoucherRequestDocument } from "../../../../../database/mongodb/models/voucher-request"
import { GetVoucherRequestsByUserQuery } from "./get-voucher-requests-by-user.query"

@QueryHandler(GetVoucherRequestsByUserQuery)
export class GetVoucherRequestsByUserHandler implements IQueryHandler<GetVoucherRequestsByUserQuery> {
  constructor(
    @InjectModel("voucherRequests")
    private readonly voucherRequestModel: Model<VoucherRequestDocument>,
  ) {}

  async execute(query: GetVoucherRequestsByUserQuery) {
    return this.voucherRequestModel.aggregate(this.buildPipeline(query.userId))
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
          as: "course",
          from: "courses",
          let: { courseId: "$course" },
          pipeline: [
            {
              $match: {
                $expr: { $eq: ["$_id", "$$courseId"] },
                deletedAt: { $exists: false },
              },
            },
            { $project: { _id: 1, coverURL: 1, title: 1 } },
          ],
        },
      },
      {
        $set: {
          course: { $arrayElemAt: ["$course", 0] },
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
      { $set: { planDoc: { $arrayElemAt: ["$planDoc", 0] } } },
      {
        $project: {
          _id: 0,
          course: 1,
          handledAt: 1,
          plan: {
            code: "$planDoc.code",
            name: "$planDoc.name",
            planId: { $toString: "$planDoc._id" },
            price: "$planDoc.price",
          },
          requestedAt: 1,
          status: 1,
          voucherRequestId: { $toString: "$_id" },
        },
      },
    ]
  }
}
