import { HttpException, HttpStatus } from "@nestjs/common"
import { IQueryHandler, QueryHandler } from "@nestjs/cqrs"
import { InjectModel } from "@nestjs/mongoose"
import { Model, Types } from "mongoose"

import { CohortInstructor as CohortInstructorDocument } from "../../../../../database/mongodb/models/cohort-instructor"
import { ErrorCode } from "../../../../utils/constants"
import { GetAffectedCohortInstructorQuery } from "./get-affected-cohort-instructor.query"

@QueryHandler(GetAffectedCohortInstructorQuery)
export class GetAffectedCohortInstructorHandler implements IQueryHandler<GetAffectedCohortInstructorQuery> {
  constructor(
    @InjectModel(CohortInstructorDocument.name)
    private readonly cohortInstructorModel: Model<CohortInstructorDocument>,
  ) {}

  async execute(query: GetAffectedCohortInstructorQuery) {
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
