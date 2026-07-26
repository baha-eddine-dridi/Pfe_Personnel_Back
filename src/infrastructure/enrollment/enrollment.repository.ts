import { Injectable } from "@nestjs/common"
import { EventBus } from "@nestjs/cqrs"
import { InjectModel } from "@nestjs/mongoose"
import { Effect } from "effect"
import { Model, Types } from "mongoose"

import { Cohort as CohortDocument } from "../../../database/mongodb/models/cohort"
import { Enrollment as EnrollmentDocument } from "../../../database/mongodb/models/enrollment"
import {
  Enrollment,
  EnrollmentFactoryResult,
} from "../../domain/enrollment/enrollment"
import { EnrollmentDetailsValidationError } from "../../domain/enrollment/errors/enrollment-details-validation"
import { formatPersistence } from "../../utils/format-persistence"
import { DbError, makeDbError } from "../../utils/types"

type CohortModelType = Model<CohortDocument>
type EnrollmentModelType = Model<EnrollmentDocument>

@Injectable()
export class EnrollmentRepository {
  constructor(
    @InjectModel(EnrollmentDocument.name)
    private readonly enrollmentModel: EnrollmentModelType,
    @InjectModel(CohortDocument.name)
    private readonly cohortModel: CohortModelType,
    private readonly eventBus: EventBus,
  ) {}

  existsByStudentAndCourse(
    studentId: string,
    courseId: string,
  ): Effect.Effect<boolean, DbError, never> {
    const self = this
    return Effect.gen(function* (_) {
      // Check ALL cohorts for this course (active + incoming + completed)
      // A student enrolled in any cohort of this course should not re-subscribe
      const cohorts = yield* _(
        Effect.tryPromise({
          catch: makeDbError,
          try: () =>
            self.cohortModel
              .find({
                course: new Types.ObjectId(courseId),
              } as any)
              .select("_id")
              .exec(),
        }),
      )

      if (cohorts.length === 0) return false

      const cohortIds = cohorts.map((c: any) => c._id)
      const enrollment = yield* _(
        Effect.tryPromise({
          catch: makeDbError,
          try: () =>
            self.enrollmentModel
              .findOne({
                cohort: { $in: cohortIds },
                deletedAt: { $exists: false },
                student: new Types.ObjectId(studentId),
              } as any)
              .exec(),
        }),
      )

      return enrollment !== null
    })
  }

  findByIdAndCohort(
    enrollmentId: string,
    cohortId: string,
  ): Effect.Effect<
    Enrollment | null,
    DbError | EnrollmentDetailsValidationError,
    never
  > {
    const self = this
    return Effect.gen(function* (_) {
      const doc = yield* _(
        Effect.tryPromise({
          catch: makeDbError,
          try: () =>
            self.enrollmentModel
              .findOne({
                _id: new Types.ObjectId(enrollmentId),
                cohort: new Types.ObjectId(cohortId),
                deletedAt: { $exists: false },
              } as any)
              .exec(),
        }),
      )

      if (!doc) return null
      return yield* _(self.toDomain(doc))
    })
  }

  findByStudentAndCohort(
    studentId: string,
    cohortId: string,
  ): Effect.Effect<
    Enrollment | null,
    DbError | EnrollmentDetailsValidationError,
    never
  > {
    const self = this
    return Effect.gen(function* (_) {
      const doc = yield* _(
        Effect.tryPromise({
          catch: makeDbError,
          try: () =>
            self.enrollmentModel
              .findOne({
                cohort: new Types.ObjectId(cohortId),
                deletedAt: { $exists: false },
                student: new Types.ObjectId(studentId),
              } as any)
              .exec(),
        }),
      )

      if (!doc) return null
      return yield* _(self.toDomain(doc))
    })
  }

  save(enrollment: Enrollment): Effect.Effect<void, DbError, never> {
    const self = this
    return Effect.gen(function* (_) {
      const data = enrollment.toPrimitives()

      yield* _(
        Effect.tryPromise({
          catch: makeDbError,
          try: () =>
            self.enrollmentModel
              .findOneAndUpdate(
                { _id: new Types.ObjectId(data.id) } as any,
                formatPersistence({
                  cohort: new Types.ObjectId(data.cohortId),
                  completedLessonsCount: data.completedLessonsCount,
                  createdAt: data.createdAt,
                  enrolledAt: data.enrolledAt,
                  lessonProgressPointer: data.lessonProgressPointer
                    ? new Types.ObjectId(data.lessonProgressPointer)
                    : undefined,
                  moduleProgressPointer: data.moduleProgressPointer
                    ? new Types.ObjectId(data.moduleProgressPointer)
                    : undefined,
                  score: data.score,
                  student: new Types.ObjectId(data.studentId),
                  subscription: new Types.ObjectId(data.subscriptionId),
                  updatedAt: data.updatedAt,
                }),
                { new: true, upsert: true },
              )
              .exec(),
        }),
      )

      const events = enrollment.pullDomainEvents()
      events.forEach((event) => self.eventBus.publish(event))
    })
  }

  softDelete(enrollmentId: string): Effect.Effect<void, DbError, never> {
    const self = this
    return Effect.tryPromise({
      catch: makeDbError,
      try: () =>
        self.enrollmentModel
          .findOneAndUpdate({ _id: new Types.ObjectId(enrollmentId) } as any, {
            $set: { deletedAt: new Date() },
          })
          .exec(),
    })
  }

  private toDomain(doc: EnrollmentDocument): EnrollmentFactoryResult {
    return Enrollment.create({
      cohortId: (doc as any).cohort?.toString(),
      completedLessonsCount: doc.completedLessonsCount,
      createdAt: doc.createdAt,
      enrolledAt: doc.enrolledAt,
      id: (doc as any)._id.toString(),
      lessonProgressPointer: (doc as any).lessonProgressPointer?.toString(),
      moduleProgressPointer: (doc as any).moduleProgressPointer?.toString(),
      score: doc.score,
      studentId: (doc as any).student?.toString(),
      subscriptionId: (doc as any).subscription?.toString(),
      updatedAt: doc.updatedAt,
    })
  }
}
