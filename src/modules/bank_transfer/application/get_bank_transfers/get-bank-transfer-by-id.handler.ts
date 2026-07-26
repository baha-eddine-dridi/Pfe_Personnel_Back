import { IQueryHandler, QueryHandler } from "@nestjs/cqrs"
import { InjectModel } from "@nestjs/mongoose"
import { Model, PipelineStage, Types } from "mongoose"

import { BankTransfer as BankTransferDocument } from "../../../../../database/mongodb/models/bank-transfer"
import { BankTransferNotFoundError } from "../../../../domain/bank_transfer/errors/bank-transfer-not-found"
import { GetBankTransferByIdQuery } from "./get-bank-transfer-by-id.query"

@QueryHandler(GetBankTransferByIdQuery)
export class GetBankTransferByIdHandler implements IQueryHandler<GetBankTransferByIdQuery> {
  constructor(
    @InjectModel(BankTransferDocument.name)
    private readonly bankTransferModel: Model<BankTransferDocument>,
  ) {}

  async execute(query: GetBankTransferByIdQuery) {
    const results = await this.bankTransferModel.aggregate(
      this.buildPipeline(query.bankTransferRequestId),
    )

    if (results.length === 0) {
      throw new BankTransferNotFoundError({
        bankTransferRequestId: query.bankTransferRequestId,
      })
    }

    return results[0]
  }

  private buildPipeline(bankTransferRequestId: string): PipelineStage[] {
    return [
      {
        $match: {
          _id: new Types.ObjectId(bankTransferRequestId),
          deletedAt: { $exists: false },
        },
      },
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
