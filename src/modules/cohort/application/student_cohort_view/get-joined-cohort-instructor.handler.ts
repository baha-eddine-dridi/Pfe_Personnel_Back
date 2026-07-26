import { HttpException, HttpStatus } from "@nestjs/common"
import { IQueryHandler, QueryHandler } from "@nestjs/cqrs"
import { InjectModel } from "@nestjs/mongoose"
import { Model, Types } from "mongoose"

import { CohortInstructor as CohortInstructorDocument } from "../../../../../database/mongodb/models/cohort-instructor"
import { Enrollment as EnrollmentDocument } from "../../../../../database/mongodb/models/enrollment"
import { ErrorCode } from "../../../../utils/constants"
import { GetJoinedCohortInstructorQuery } from "./get-joined-cohort-instructor.query"

@QueryHandler(GetJoinedCohortInstructorQuery)
export class GetJoinedCohortInstructorHandler implements IQueryHandler<GetJoinedCohortInstructorQuery> {
  constructor(
    @InjectModel(EnrollmentDocument.name)
    private readonly enrollmentModel: Model<EnrollmentDocument>,
    @InjectModel(CohortInstructorDocument.name)
    private readonly cohortInstructorModel: Model<CohortInstructorDocument>,
  ) {}

  async execute(query: GetJoinedCohortInstructorQuery) {
    // Verify student belongs to this cohort
    const membership = await this.enrollmentModel.findOne({
      cohort: new Types.ObjectId(query.cohortId),
      deletedAt: { $exists: false },
      student: new Types.ObjectId(query.studentId),
    } as any)

    if (!membership) {
      throw new HttpException(
        { code: ErrorCode.RESOURCE_ACCESS_FORBIDDEN },
        HttpStatus.FORBIDDEN,
      )
    }

    const instructor = await this.cohortInstructorModel
      .findOne({
        cohort: new Types.ObjectId(query.cohortId),
        deletedAt: { $exists: false },
        instructor: new Types.ObjectId(query.userId),
      } as any)
      .populate("instructor", "_id fullName email avatar")
      .lean()
      .exec()

    return instructor ?? null
  }
}
