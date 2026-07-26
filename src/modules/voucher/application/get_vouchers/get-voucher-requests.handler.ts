import { IQueryHandler, QueryHandler } from "@nestjs/cqrs"
import { InjectModel } from "@nestjs/mongoose"
import { Model, PipelineStage } from "mongoose"

import { VoucherRequest as VoucherRequestDocument } from "../../../../../database/mongodb/models/voucher-request"
import { GetVoucherRequestsQuery } from "./get-voucher-requests.query"

@QueryHandler(GetVoucherRequestsQuery)
export class GetVoucherRequestsHandler implements IQueryHandler<GetVoucherRequestsQuery> {
  constructor(
    @InjectModel("voucherRequests")
    private readonly voucherRequestModel: Model<VoucherRequestDocument>,
  ) {}

  async execute(_query: GetVoucherRequestsQuery) {
    return this.voucherRequestModel.aggregate(this.buildPipeline())
  }

  private buildPipeline(): PipelineStage[] {
    return [
      { $match: { deletedAt: { $exists: false } } },
      {
        $lookup: {
          as: "student",
          from: "users",
          let: { studentId: "$student" },
          pipeline: [
            {
              $match: {
                $expr: { $eq: ["$_id", "$$studentId"] },
                deletedAt: { $exists: false },
              },
            },
            { $project: { _id: 1, avatar: 1, email: 1, fullName: 1 } },
          ],
        },
      },
      {
        $set: {
          student: { $arrayElemAt: ["$student", 0] },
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
          student: 1,
          voucherRequestId: { $toString: "$_id" },
        },
      },
    ]
  }
}
