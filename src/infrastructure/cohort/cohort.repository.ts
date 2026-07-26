import { Injectable } from "@nestjs/common"
import { EventBus } from "@nestjs/cqrs"
import { InjectModel } from "@nestjs/mongoose"
import { Effect } from "effect"
import { Model, Types } from "mongoose"

import { Cohort as CohortDocument } from "../../../database/mongodb/models/cohort"
import {
  Cohort,
  CohortFactoryResult,
  CohortStatus,
} from "../../domain/cohort/cohort"
import { BadCohortTimestampsOrderError } from "../../domain/cohort/errors/bad-cohort-timestamps-order"
import { CohortDetailsValidationError } from "../../domain/cohort/errors/cohort-details-validation"
import { InvalidCohortDateRangeError } from "../../domain/cohort/errors/invalid-cohort-date-range"
import { formatPersistence } from "../../utils/format-persistence"
import { DbError, makeDbError } from "../../utils/types"

type CohortModelType = Model<CohortDocument>

@Injectable()
export class CohortRepository {
  constructor(
    @InjectModel(CohortDocument.name)
    private readonly cohortModel: CohortModelType,
    private readonly eventBus: EventBus,
  ) {}

  // Find an ongoing or incoming cohort for a given course — used during voucher redemption
  // to decide whether to enroll the student directly or add them to the waitlist
  findActiveByCourseId(
    courseId: string,
  ): Effect.Effect<
    Cohort | null,
    | BadCohortTimestampsOrderError
    | CohortDetailsValidationError
    | DbError
    | InvalidCohortDateRangeError,
    never
  > {
    const self = this

    return Effect.gen(function* (_) {
      const cohortDoc = yield* _(
        Effect.tryPromise({
          catch: makeDbError,
          try: () =>
            self.cohortModel
              .findOne({
                course: new Types.ObjectId(courseId),
                deletedAt: { $exists: false },
                status: { $in: ["ongoing", "incoming"] },
              } as any)
              .exec(),
        }),
      )

      if (!cohortDoc) return null

      return yield* _(self.cohortToDomain(cohortDoc))
    })
  }

  findById(
    cohortId: string,
  ): Effect.Effect<
    Cohort | null,
    | BadCohortTimestampsOrderError
    | CohortDetailsValidationError
    | DbError
    | InvalidCohortDateRangeError,
    never
  > {
    const self = this

    return Effect.gen(function* (_) {
      const cohortDoc = yield* _(
        Effect.tryPromise({
          catch: makeDbError,
          try: () =>
            self.cohortModel
              .findOne({
                _id: new Types.ObjectId(cohortId),
                deletedAt: { $exists: false },
              } as any)
              .exec(),
        }),
      )

      if (!cohortDoc) return null

      return yield* _(self.cohortToDomain(cohortDoc))
    })
  }

  save(cohort: Cohort): Effect.Effect<void, DbError, never> {
    const self = this

    return Effect.gen(function* (_) {
      const data = cohort.toPrimitives()

      yield* _(
        Effect.tryPromise({
          catch: makeDbError,
          try: () =>
            self.cohortModel
              .findOneAndUpdate(
                { _id: new Types.ObjectId(data.id) } as any,
                formatPersistence({
                  course: new Types.ObjectId(data.courseId),
                  createdAt: data.createdAt,
                  endDate: data.endDate,
                  instructorsCount: data.instructorsCount,
                  name: data.name,
                  startDate: data.startDate,
                  status: data.status,
                  studentsCount: data.studentsCount,
                  updatedAt: data.updatedAt,
                }),
                { new: true, upsert: true },
              )
              .exec(),
        }),
      )

      const events = cohort.pullDomainEvents()
      events.forEach((event) => self.eventBus.publish(event))
    })
  }

  softDelete(cohortId: string): Effect.Effect<void, DbError, never> {
    const self = this

    return Effect.gen(function* (_) {
      yield* _(
        Effect.tryPromise({
          catch: makeDbError,
          try: () =>
            self.cohortModel
              .findOneAndUpdate({ _id: new Types.ObjectId(cohortId) } as any, {
                $set: { deletedAt: new Date() },
              })
              .exec(),
        }),
      )
    })
  }

  private cohortToDomain(doc: CohortDocument): CohortFactoryResult {
    return Cohort.create({
      courseId: doc.course.toString(),
      createdAt: doc.createdAt,
      endDate: doc.endDate,
      id: (doc as any)._id.toString(),
      instructorsCount: doc.instructorsCount,
      name: doc.name,
      startDate: doc.startDate,
      status: doc.status as CohortStatus,
      studentsCount: doc.studentsCount,
      updatedAt: doc.updatedAt,
    })
  }
}
