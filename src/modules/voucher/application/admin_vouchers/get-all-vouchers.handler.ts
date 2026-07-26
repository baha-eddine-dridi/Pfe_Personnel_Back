import { IQueryHandler, QueryHandler } from "@nestjs/cqrs"
import { InjectModel } from "@nestjs/mongoose"
import { Model, PipelineStage } from "mongoose"

import { Voucher as VoucherDocument } from "../../../../../database/mongodb/models/voucher"
import { GetAllVouchersQuery } from "./get-all-vouchers.query"

@QueryHandler(GetAllVouchersQuery)
export class GetAllVouchersHandler implements IQueryHandler<GetAllVouchersQuery> {
  constructor(
    @InjectModel(VoucherDocument.name)
    private readonly voucherModel: Model<VoucherDocument>,
  ) {}

  async execute(_query: GetAllVouchersQuery) {
    return this.voucherModel.aggregate(this.buildPipeline())
  }

  private buildPipeline(): PipelineStage[] {
    return [
      {
        $lookup: {
          as: "sub",
          from: "subscriptions",
          let: { subId: "$subscription" },
          pipeline: [
            { $match: { $expr: { $eq: ["$_id", "$$subId"] } } },
            { $project: { _id: 0, course: 1, plan: 1, student: 1 } },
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
        $lookup: {
          as: "plan",
          from: "plans",
          let: { planId: "$sub.plan" },
          pipeline: [
            { $match: { $expr: { $eq: ["$_id", "$$planId"] } } },
            { $project: { _id: 1, code: 1, name: 1, price: 1 } },
          ],
        },
      },
      { $set: { plan: { $arrayElemAt: ["$plan", 0] } } },
      {
        $project: {
          _id: 0,
          code: 1,
          course: 1,
          generatedAt: 1,
          plan: {
            code: "$plan.code",
            name: "$plan.name",
            planId: { $toString: "$plan._id" },
            price: "$plan.price",
          },
          redeemedAt: 1,
          status: 1,
          student: 1,
          voucherId: { $toString: "$_id" },
        },
      },
    ]
  }
}
