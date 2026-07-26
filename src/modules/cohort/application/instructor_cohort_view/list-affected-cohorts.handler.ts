import { IQueryHandler, QueryHandler } from "@nestjs/cqrs"
import { InjectModel } from "@nestjs/mongoose"
import { Model, PipelineStage, Types } from "mongoose"

import { CohortInstructor as CohortInstructorDocument } from "../../../../../database/mongodb/models/cohort-instructor"
import { ListAffectedCohortsQuery } from "./list-affected-cohorts.query"

@QueryHandler(ListAffectedCohortsQuery)
export class ListAffectedCohortsHandler implements IQueryHandler<ListAffectedCohortsQuery> {
  constructor(
    @InjectModel(CohortInstructorDocument.name)
    private readonly cohortInstructorModel: Model<CohortInstructorDocument>,
  ) {}

  async execute(query: ListAffectedCohortsQuery) {
    return this.cohortInstructorModel.aggregate(
      this.buildPipeline(query.instructorId),
    )
  }

  private buildPipeline(instructorId: string): PipelineStage[] {
    return [
      {
        $match: {
          deletedAt: { $exists: false },
          instructor: new Types.ObjectId(instructorId),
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
          assignedAt: "$assignedAt",
          cohortId: { $toString: "$cohortData._id" },
          endDate: "$cohortData.endDate",
          enrollmentCount: { $size: "$allEnrollments" },
          name: "$cohortData.name",
          startDate: "$cohortData.startDate",
          status: "$cohortData.status",
        },
      },
    ]
  }
}
