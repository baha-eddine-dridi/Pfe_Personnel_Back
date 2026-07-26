import { Injectable } from "@nestjs/common"
import { InjectModel } from "@nestjs/mongoose"
import { Effect } from "effect"
import { Model, Types } from "mongoose"

import { CohortInstructor as CohortInstructorDocument } from "../../../database/mongodb/models/cohort-instructor"
import { DbError, makeDbError } from "../../utils/types"

@Injectable()
export class CohortInstructorRepository {
  constructor(
    @InjectModel(CohortInstructorDocument.name)
    private readonly cohortInstructorModel: Model<CohortInstructorDocument>,
  ) {}

  findAllByCohort(
    cohortId: string,
  ): Effect.Effect<CohortInstructorDocument[], DbError, never> {
    const self = this

    return Effect.tryPromise({
      catch: makeDbError,
      try: () =>
        self.cohortInstructorModel
          .find({
            cohort: new Types.ObjectId(cohortId),
            deletedAt: { $exists: false },
          } as any)
          .populate("instructor", "_id fullName email avatar")
          .exec(),
    })
  }

  findByCohortAndInstructor(
    cohortId: string,
    instructorId: string,
  ): Effect.Effect<CohortInstructorDocument | null, DbError, never> {
    const self = this

    return Effect.tryPromise({
      catch: makeDbError,
      try: () =>
        self.cohortInstructorModel
          .findOne({
            cohort: new Types.ObjectId(cohortId),
            deletedAt: { $exists: false },
            instructor: new Types.ObjectId(instructorId),
          } as any)
          .exec(),
    })
  }

  save(
    cohortId: string,
    instructorId: string,
  ): Effect.Effect<void, DbError, never> {
    const self = this

    return Effect.tryPromise({
      catch: makeDbError,
      try: () =>
        self.cohortInstructorModel
          .findOneAndUpdate(
            {
              cohort: new Types.ObjectId(cohortId),
              instructor: new Types.ObjectId(instructorId),
            } as any,
            {
              $set: {
                assignedAt: new Date(),
                cohort: new Types.ObjectId(cohortId),
                instructor: new Types.ObjectId(instructorId),
                updatedAt: new Date(),
              },
              $unset: { deletedAt: "" },
            },
            { new: true, upsert: true },
          )
          .exec(),
    })
  }

  softDelete(
    cohortId: string,
    instructorId: string,
  ): Effect.Effect<boolean, DbError, never> {
    const self = this

    return Effect.gen(function* (_) {
      const result = yield* _(
        Effect.tryPromise({
          catch: makeDbError,
          try: () =>
            self.cohortInstructorModel
              .findOneAndUpdate(
                {
                  cohort: new Types.ObjectId(cohortId),
                  deletedAt: { $exists: false },
                  instructor: new Types.ObjectId(instructorId),
                } as any,
                { $set: { deletedAt: new Date() } },
              )
              .exec(),
        }),
      )

      return result !== null
    })
  }
}
