import { HttpException, HttpStatus } from "@nestjs/common"
import { IQueryHandler, QueryHandler } from "@nestjs/cqrs"
import { InjectModel } from "@nestjs/mongoose"
import { Model, Types } from "mongoose"

import { Cohort as CohortDocument } from "../../../../../database/mongodb/models/cohort"
import { Enrollment as EnrollmentDocument } from "../../../../../database/mongodb/models/enrollment"
import { ErrorCode } from "../../../../utils/constants"
import { GetJoinedCohortQuery } from "./get-joined-cohort.query"

@QueryHandler(GetJoinedCohortQuery)
export class GetJoinedCohortHandler implements IQueryHandler<GetJoinedCohortQuery> {
  constructor(
    @InjectModel(EnrollmentDocument.name)
    private readonly enrollmentModel: Model<EnrollmentDocument>,
    @InjectModel(CohortDocument.name)
    private readonly cohortModel: Model<CohortDocument>,
  ) {}

  async execute(query: GetJoinedCohortQuery) {
    const enrollment = await this.enrollmentModel.findOne({
      cohort: new Types.ObjectId(query.cohortId),
      deletedAt: { $exists: false },
      student: new Types.ObjectId(query.studentId),
    } as any)

    if (!enrollment) {
      throw new HttpException(
        { code: ErrorCode.RESOURCE_ACCESS_FORBIDDEN },
        HttpStatus.FORBIDDEN,
      )
    }

    const cohort = await this.cohortModel.findOne({
      _id: new Types.ObjectId(query.cohortId),
      deletedAt: { $exists: false },
    } as any)

    if (!cohort) return null

    return {
      cohortId: cohort._id.toString(),
      createdAt: cohort.createdAt,
      endDate: cohort.endDate,
      name: cohort.name,
      startDate: cohort.startDate,
      status: cohort.status,
    }
  }
}
