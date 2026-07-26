import { IQueryHandler, QueryHandler } from "@nestjs/cqrs"
import { InjectModel } from "@nestjs/mongoose"
import { Model, PipelineStage, Types } from "mongoose"

import { Enrollment as EnrollmentDocument } from "../../../../../database/mongodb/models/enrollment"
import { GetCohortEnrollmentsQuery } from "./get-cohort-enrollments.query"

@QueryHandler(GetCohortEnrollmentsQuery)
export class GetCohortEnrollmentsHandler implements IQueryHandler<GetCohortEnrollmentsQuery> {
  constructor(
    @InjectModel(EnrollmentDocument.name)
    private readonly enrollmentModel: Model<EnrollmentDocument>,
  ) {}

  async execute(query: GetCohortEnrollmentsQuery) {
    return this.enrollmentModel.aggregate(this.buildPipeline(query.cohortId))
  }

  private buildPipeline(cohortId: string): PipelineStage[] {
    return [
      {
        $match: {
          cohort: new Types.ObjectId(cohortId),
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
      {
        $set: {
          student: { $arrayElemAt: ["$student", 0] },
        },
      },
      {
        $project: {
          _id: 0,
          completedLessonsCount: 1,
          createdAt: 1,
          enrolledAt: 1,
          enrollmentId: { $toString: "$_id" },
          score: 1,
          student: 1,
          updatedAt: 1,
        },
      },
    ]
  }
}
