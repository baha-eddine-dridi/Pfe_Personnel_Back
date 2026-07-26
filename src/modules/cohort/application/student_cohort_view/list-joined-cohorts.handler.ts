import { HttpException, HttpStatus } from "@nestjs/common"
import { IQueryHandler, QueryHandler } from "@nestjs/cqrs"
import { InjectModel } from "@nestjs/mongoose"
import { Model, PipelineStage, Types } from "mongoose"

import { Enrollment as EnrollmentDocument } from "../../../../../database/mongodb/models/enrollment"
import { ErrorCode } from "../../../../utils/constants"
import { ListJoinedCohortsQuery } from "./list-joined-cohorts.query"

@QueryHandler(ListJoinedCohortsQuery)
export class ListJoinedCohortsHandler implements IQueryHandler<ListJoinedCohortsQuery> {
  constructor(
    @InjectModel(EnrollmentDocument.name)
    private readonly enrollmentModel: Model<EnrollmentDocument>,
  ) {}

  async execute(query: ListJoinedCohortsQuery) {
    const results = await this.enrollmentModel.aggregate(
      this.buildPipeline(query.studentId),
    )
    return results
  }

  private buildPipeline(studentId: string): PipelineStage[] {
    return [
      {
        $match: {
          deletedAt: { $exists: false },
          student: new Types.ObjectId(studentId),
        },
      },
      {
        $lookup: {
          as: "cohortData",
          from: "cohorts",
          let: { cohortId: "$cohort" },
          pipeline: [
            {
              $match: {
                $expr: { $eq: ["$_id", "$$cohortId"] },
                deletedAt: { $exists: false },
              },
            },
          ],
        },
      },
      { $unwind: "$cohortData" },
      {
        $lookup: {
          as: "allEnrollments",
          from: "enrollments",
          let: { cohortId: "$cohortData._id" },
          pipeline: [
            {
              $match: {
                $expr: { $eq: ["$cohort", "$$cohortId"] },
                deletedAt: { $exists: false },
              },
            },
          ],
        },
      },
      {
        $project: {
          _id: 0,
          cohortId: { $toString: "$cohortData._id" },
          endDate: "$cohortData.endDate",
          enrolledAt: "$enrolledAt",
          enrollmentCount: { $size: "$allEnrollments" },
          name: "$cohortData.name",
          startDate: "$cohortData.startDate",
          status: "$cohortData.status",
        },
      },
    ]
  }
}
