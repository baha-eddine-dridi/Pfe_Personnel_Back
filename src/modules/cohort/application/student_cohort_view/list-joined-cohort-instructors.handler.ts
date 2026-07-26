import { HttpException, HttpStatus } from "@nestjs/common"
import { IQueryHandler, QueryHandler } from "@nestjs/cqrs"
import { InjectModel } from "@nestjs/mongoose"
import { Model, Types } from "mongoose"

import { CohortInstructor as CohortInstructorDocument } from "../../../../../database/mongodb/models/cohort-instructor"
import { Enrollment as EnrollmentDocument } from "../../../../../database/mongodb/models/enrollment"
import { ErrorCode } from "../../../../utils/constants"
import { ListJoinedCohortInstructorsQuery } from "./list-joined-cohort-instructors.query"

@QueryHandler(ListJoinedCohortInstructorsQuery)
export class ListJoinedCohortInstructorsHandler implements IQueryHandler<ListJoinedCohortInstructorsQuery> {
  constructor(
    @InjectModel(EnrollmentDocument.name)
    private readonly enrollmentModel: Model<EnrollmentDocument>,
    @InjectModel(CohortInstructorDocument.name)
    private readonly cohortInstructorModel: Model<CohortInstructorDocument>,
  ) {}

  async execute(query: ListJoinedCohortInstructorsQuery) {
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

    const docs = await this.cohortInstructorModel
      .find({
        cohort: new Types.ObjectId(query.cohortId),
        deletedAt: { $exists: false },
      } as any)
      .populate("instructor", "_id fullName email avatar")
      .lean()
      .exec()

    return docs.map((doc: any) => ({
      _id: String(doc._id),
      assignedAt: doc.createdAt ?? doc.assignedAt ?? null,
      instructor:
        doc.instructor && typeof doc.instructor === "object"
          ? {
              _id: String(doc.instructor._id),
              avatar: doc.instructor.avatar ?? null,
              email: doc.instructor.email ?? null,
              fullName: doc.instructor.fullName ?? null,
            }
          : null,
    }))
  }
}
