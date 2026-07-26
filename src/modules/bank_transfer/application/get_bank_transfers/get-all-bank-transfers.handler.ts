import { IQueryHandler, QueryHandler } from "@nestjs/cqrs"
import { InjectModel } from "@nestjs/mongoose"
import { Model, PipelineStage } from "mongoose"

import { BankTransfer as BankTransferDocument } from "../../../../../database/mongodb/models/bank-transfer"
import { GetAllBankTransfersQuery } from "./get-all-bank-transfers.query"

@QueryHandler(GetAllBankTransfersQuery)
export class GetAllBankTransfersHandler implements IQueryHandler<GetAllBankTransfersQuery> {
  constructor(
    @InjectModel(BankTransferDocument.name)
    private readonly bankTransferModel: Model<BankTransferDocument>,
  ) {}

  async execute(_query: GetAllBankTransfersQuery) {
    return this.bankTransferModel.aggregate(this.buildPipeline())
  }

  private buildPipeline(): PipelineStage[] {
    return [
      { $match: { deletedAt: { $exists: false } } },
      {
        $lookup: {
          as: "subscriptionData",
          from: "subscriptions",
          let: { subscriptionId: "$subscription" },
          pipeline: [
            {
              $match: {
                $expr: { $eq: ["$_id", "$$subscriptionId"] },
              },
            },
            {
              $project: {
                _id: 0,
                course: { $toString: "$course" },
                plan: 1,
                student: { $toString: "$student" },
              },
            },
          ],
        },
      },
      {
        $unwind: {
          path: "$subscriptionData",
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $lookup: {
          as: "plan",
          from: "plans",
          let: { planId: "$subscriptionData.plan" },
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
          bankTransferDocumentURL: 1,
          courseId: "$subscriptionData.course",
          createdAt: 1,
          id: { $toString: "$_id" },
          plan: {
            code: "$plan.code",
            name: "$plan.name",
            planId: { $toString: "$plan._id" },
            price: "$plan.price",
          },
          reviewedAt: 1,
          status: 1,
          studentId: "$subscriptionData.student",
          submittedAt: 1,
          subscriptionId: { $toString: "$subscription" },
        },
      },
    ]
  }
}
