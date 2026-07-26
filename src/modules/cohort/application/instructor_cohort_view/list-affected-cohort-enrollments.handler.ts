import { HttpException, HttpStatus } from "@nestjs/common"
import { IQueryHandler, QueryHandler } from "@nestjs/cqrs"
import { InjectModel } from "@nestjs/mongoose"
import { Model, PipelineStage, Types } from "mongoose"

import { CohortInstructor as CohortInstructorDocument } from "../../../../../database/mongodb/models/cohort-instructor"
import { Enrollment as EnrollmentDocument } from "../../../../../database/mongodb/models/enrollment"
import { ErrorCode } from "../../../../utils/constants"
import { ListAffectedCohortEnrollmentsQuery } from "./list-affected-cohort-enrollments.query"

@QueryHandler(ListAffectedCohortEnrollmentsQuery)
export class ListAffectedCohortEnrollmentsHandler implements IQueryHandler<ListAffectedCohortEnrollmentsQuery> {
  constructor(
    @InjectModel(CohortInstructorDocument.name)
    private readonly cohortInstructorModel: Model<CohortInstructorDocument>,
    @InjectModel(EnrollmentDocument.name)
    private readonly enrollmentModel: Model<EnrollmentDocument>,
  ) {}

  async execute(query: ListAffectedCohortEnrollmentsQuery) {
    // Verify instructor is assigned to this cohort
    const assignment = await this.cohortInstructorModel.findOne({
      cohort: new Types.ObjectId(query.cohortId),
      deletedAt: { $exists: false },
      instructor: new Types.ObjectId(query.instructorId),
    } as any)

    if (!assignment) {
      throw new HttpException(
        { code: ErrorCode.RESOURCE_ACCESS_FORBIDDEN },
        HttpStatus.FORBIDDEN,
      )
    }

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
          createdAt: 1,
          enrolledAt: 1,
          enrollmentId: { $toString: "$_id" },
          student: 1,
        },
      },
    ]
  }
}
