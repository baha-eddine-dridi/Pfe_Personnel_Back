import { HttpException, HttpStatus } from "@nestjs/common"
import { IQueryHandler, QueryHandler } from "@nestjs/cqrs"
import { InjectModel } from "@nestjs/mongoose"
import { Model, Types } from "mongoose"

import { CohortInstructor as CohortInstructorDocument } from "../../../../../database/mongodb/models/cohort-instructor"
import { ErrorCode } from "../../../../utils/constants"
import { ListAffectedCohortInstructorsQuery } from "./list-affected-cohort-instructors.query"

@QueryHandler(ListAffectedCohortInstructorsQuery)
export class ListAffectedCohortInstructorsHandler implements IQueryHandler<ListAffectedCohortInstructorsQuery> {
  constructor(
    @InjectModel(CohortInstructorDocument.name)
    private readonly cohortInstructorModel: Model<CohortInstructorDocument>,
  ) {}

  async execute(query: ListAffectedCohortInstructorsQuery) {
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
