import { IQueryHandler, QueryHandler } from "@nestjs/cqrs"
import { InjectModel } from "@nestjs/mongoose"
import { Model, PipelineStage, Types } from "mongoose"

import { VoucherRequest as VoucherRequestDocument } from "../../../../../database/mongodb/models/voucher-request"
import { VoucherRequestNotFoundError } from "../../../../domain/voucher_request/errors/voucher-request-not-found"
import { GetVoucherRequestByIdQuery } from "./get-voucher-request-by-id.query"

@QueryHandler(GetVoucherRequestByIdQuery)
export class GetVoucherRequestByIdHandler implements IQueryHandler<GetVoucherRequestByIdQuery> {
  constructor(
    @InjectModel("voucherRequests")
    private readonly voucherRequestModel: Model<VoucherRequestDocument>,
  ) {}

  async execute(query: GetVoucherRequestByIdQuery) {
    const results = await this.voucherRequestModel.aggregate(
      this.buildPipeline(query.voucherRequestId),
    )

    if (!results.length) {
      throw new VoucherRequestNotFoundError({
        voucherRequestId: query.voucherRequestId,
      })
    }

    return results[0]
  }

  private buildPipeline(voucherRequestId: string): PipelineStage[] {
    return [
      {
        $match: {
          _id: new Types.ObjectId(voucherRequestId),
          deletedAt: { $exists: false },
        },
      },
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
      { $set: { student: { $arrayElemAt: ["$student", 0] } } },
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
      { $set: { course: { $arrayElemAt: ["$course", 0] } } },
      {
        $project: {
          _id: 0,
          course: 1,
          handledAt: 1,
          requestedAt: 1,
          status: 1,
          student: 1,
          voucherRequestId: { $toString: "$_id" },
        },
      },
    ]
  }
}
