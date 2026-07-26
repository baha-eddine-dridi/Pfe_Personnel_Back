import { IQueryHandler, QueryHandler } from "@nestjs/cqrs"
import { InjectModel } from "@nestjs/mongoose"
import { Model, PipelineStage, Types } from "mongoose"

import { Voucher as VoucherDocument } from "../../../../../database/mongodb/models/voucher"
import { VoucherNotFoundError } from "../../../../domain/voucher/errors/voucher-not-found"
import { GetVoucherByIdQuery } from "./get-voucher-by-id.query"

@QueryHandler(GetVoucherByIdQuery)
export class GetVoucherByIdHandler implements IQueryHandler<GetVoucherByIdQuery> {
  constructor(
    @InjectModel(VoucherDocument.name)
    private readonly voucherModel: Model<VoucherDocument>,
  ) {}

  async execute(query: GetVoucherByIdQuery) {
    const results = await this.voucherModel.aggregate(
      this.buildPipeline(query.voucherId),
    )

    if (!results.length) {
      throw new VoucherNotFoundError({ voucherId: query.voucherId })
    }

    return results[0]
  }

  private buildPipeline(voucherId: string): PipelineStage[] {
    return [
      { $match: { _id: new Types.ObjectId(voucherId) } },
      {
        $lookup: {
          as: "sub",
          from: "subscriptions",
          let: { subId: "$subscription" },
          pipeline: [
            { $match: { $expr: { $eq: ["$_id", "$$subId"] } } },
            { $project: { _id: 0, course: 1, student: 1 } },
          ],
        },
      },
      { $set: { sub: { $arrayElemAt: ["$sub", 0] } } },
      {
        $lookup: {
          as: "student",
          from: "users",
          let: { studentId: "$sub.student" },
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
          let: { courseId: "$sub.course" },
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
          code: 1,
          course: 1,
          generatedAt: 1,
          redeemedAt: 1,
          status: 1,
          student: 1,
          voucherId: { $toString: "$_id" },
        },
      },
    ]
  }
}
