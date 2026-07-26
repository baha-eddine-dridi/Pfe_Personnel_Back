import { Injectable } from "@nestjs/common"
import { EventBus } from "@nestjs/cqrs"
import { InjectModel } from "@nestjs/mongoose"
import { Effect } from "effect"
import { Model, Types } from "mongoose"

import { WaitList as WaitlistDocument } from "../../../database/mongodb/models/waitlist"
import { WaitlistEntryDetailsValidationError } from "../../domain/waitlist/errors/waitlist-entry-details-validation"
import {
  WaitlistEntry,
  WaitlistEntryFactoryResult,
  WaitlistStatus,
} from "../../domain/waitlist/waitlist-entry"
import { formatPersistence } from "../../utils/format-persistence"
import { DbError, makeDbError } from "../../utils/types"

type WaitlistModelType = Model<WaitlistDocument>

@Injectable()
export class WaitlistRepository {
  constructor(
    @InjectModel(WaitlistDocument.name)
    private readonly waitlistModel: WaitlistModelType,
    private readonly eventBus: EventBus,
  ) {}

  delete(id: string): Effect.Effect<void, DbError, never> {
    const self = this
    return Effect.gen(function* (_) {
      yield* _(
        Effect.tryPromise({
          catch: makeDbError,
          try: () =>
            self.waitlistModel
              .deleteOne({ _id: new Types.ObjectId(id) })
              .exec(),
        }),
      )
    })
  }

  findAllByCourse(
    courseId: string,
  ): Effect.Effect<
    WaitlistEntry[],
    DbError | WaitlistEntryDetailsValidationError,
    never
  > {
    const self = this
    return Effect.gen(function* (_) {
      const docs = yield* _(
        Effect.tryPromise({
          catch: makeDbError,
          try: () =>
            self.waitlistModel
              .find({ course: new Types.ObjectId(courseId) } as any)
              .sort({ createdAt: 1 })
              .exec(),
        }),
      )
      return yield* _(Effect.all(docs.map((d) => self.toDomain(d))))
    })
  }

  findAllByStudent(
    studentId: string,
  ): Effect.Effect<
    WaitlistEntry[],
    DbError | WaitlistEntryDetailsValidationError,
    never
  > {
    const self = this
    return Effect.gen(function* (_) {
      const docs = yield* _(
        Effect.tryPromise({
          catch: makeDbError,
          try: () =>
            self.waitlistModel
              .find({ student: new Types.ObjectId(studentId) } as any)
              .sort({ createdAt: 1 })
              .exec(),
        }),
      )
      return yield* _(Effect.all(docs.map((d) => self.toDomain(d))))
    })
  }

  // Fetch only pending waitlist entries for a course — used by CohortCreatedHandler
  // to find students who should be auto-enrolled when a new cohort opens
  findAllPendingByCourse(
    courseId: string,
  ): Effect.Effect<
    WaitlistEntry[],
    DbError | WaitlistEntryDetailsValidationError,
    never
  > {
    const self = this
    return Effect.gen(function* (_) {
      const docs = yield* _(
        Effect.tryPromise({
          catch: makeDbError,
          try: () =>
            self.waitlistModel
              .find({
                course: new Types.ObjectId(courseId),
                status: "pending",
              } as any)
              .sort({ createdAt: 1 })
              .exec(),
        }),
      )
      return yield* _(Effect.all(docs.map((d) => self.toDomain(d))))
    })
  }

  findById(
    id: string,
  ): Effect.Effect<
    null | WaitlistEntry,
    DbError | WaitlistEntryDetailsValidationError,
    never
  > {
    const self = this
    return Effect.gen(function* (_) {
      const doc = yield* _(
        Effect.tryPromise({
          catch: makeDbError,
          try: () =>
            self.waitlistModel.findOne({ _id: new Types.ObjectId(id) }).exec(),
        }),
      )
      if (!doc) return null
      return yield* _(self.toDomain(doc))
    })
  }

  findPendingByStudentAndCourse(
    studentId: string,
    courseId: string,
  ): Effect.Effect<
    null | WaitlistEntry,
    DbError | WaitlistEntryDetailsValidationError,
    never
  > {
    const self = this
    return Effect.gen(function* (_) {
      const doc = yield* _(
        Effect.tryPromise({
          catch: makeDbError,
          try: () =>
            self.waitlistModel
              .findOne({
                course: new Types.ObjectId(courseId),
                status: "pending",
                student: new Types.ObjectId(studentId),
              } as any)
              .exec(),
        }),
      )
      if (!doc) return null
      return yield* _(self.toDomain(doc))
    })
  }

  save(entry: WaitlistEntry): Effect.Effect<void, DbError, never> {
    const self = this
    return Effect.gen(function* (_) {
      const data = entry.toPrimitives()

      yield* _(
        Effect.tryPromise({
          catch: makeDbError,
          try: () =>
            self.waitlistModel
              .findOneAndUpdate(
                { _id: new Types.ObjectId(data.id) } as any,
                formatPersistence({
                  cohort: data.cohortId
                    ? new Types.ObjectId(data.cohortId)
                    : undefined,
                  course: new Types.ObjectId(data.courseId),
                  createdAt: data.createdAt,
                  handledAt: data.handledAt,
                  status: data.status,
                  student: new Types.ObjectId(data.studentId),
                  updatedAt: data.updatedAt,
                }),
                { new: true, upsert: true },
              )
              .exec(),
        }),
      )

      const events = entry.pullDomainEvents()
      events.forEach((event) => self.eventBus.publish(event))
    })
  }

  private toDomain(doc: WaitlistDocument): WaitlistEntryFactoryResult {
    return WaitlistEntry.create({
      cohortId: (doc as any).cohort?.toString(),
      courseId: doc.course.toString(),
      createdAt: doc.createdAt,
      handledAt: (doc as any).handledAt,
      id: doc._id.toString(),
      status: doc.status as WaitlistStatus,
      studentId: doc.student.toString(),
      updatedAt: doc.updatedAt,
    })
  }
}
