import { Injectable } from "@nestjs/common"
import { EventBus } from "@nestjs/cqrs"
import { InjectModel } from "@nestjs/mongoose"
import { Effect } from "effect"
import { Model, Types } from "mongoose"

import { FollowUpSession as FollowUpSessionDocument } from "../../../database/mongodb/models/follow-up-session"
import { FollowUpSessionDetailsValidationError } from "../../domain/follow_up_session/errors/follow-up-session-details-validation"
import {
  FollowUpSession,
  FollowUpSessionFactoryResult,
  FollowUpSessionStatus,
} from "../../domain/follow_up_session/follow-up-session"
import { formatPersistence } from "../../utils/format-persistence"
import { DbError, makeDbError } from "../../utils/types"

type FollowUpSessionModelType = Model<FollowUpSessionDocument>

@Injectable()
export class FollowUpSessionRepository {
  constructor(
    @InjectModel(FollowUpSessionDocument.name)
    private readonly sessionModel: FollowUpSessionModelType,
    private readonly eventBus: EventBus,
  ) {}

  countByCohort(cohortId: string): Effect.Effect<number, DbError, never> {
    const self = this

    return Effect.tryPromise({
      catch: makeDbError,
      try: () =>
        self.sessionModel
          .countDocuments({
            cohort: new Types.ObjectId(cohortId),
            deletedAt: { $exists: false },
          } as any)
          .exec(),
    })
  }

  findAllByCohort(
    cohortId: string,
    options?: { limit?: number; offset?: number },
  ): Effect.Effect<
    FollowUpSession[],
    DbError | FollowUpSessionDetailsValidationError,
    never
  > {
    const self = this

    return Effect.gen(function* (_) {
      const query = self.sessionModel
        .find({
          cohort: new Types.ObjectId(cohortId),
          deletedAt: { $exists: false },
        } as any)
        .sort({ scheduledAt: -1 })

      if (options?.offset) query.skip(options.offset)
      if (options?.limit) query.limit(options.limit)

      const docs = yield* _(
        Effect.tryPromise({
          catch: makeDbError,
          try: () => query.exec(),
        }),
      )

      return yield* _(Effect.all(docs.map((d) => self.toDomain(d))))
    })
  }

  findById(
    sessionId: string,
  ): Effect.Effect<
    FollowUpSession | null,
    DbError | FollowUpSessionDetailsValidationError,
    never
  > {
    const self = this

    return Effect.gen(function* (_) {
      const doc = yield* _(
        Effect.tryPromise({
          catch: makeDbError,
          try: () =>
            self.sessionModel
              .findOne({
                _id: new Types.ObjectId(sessionId),
                deletedAt: { $exists: false },
              } as any)
              .exec(),
        }),
      )

      if (!doc) return null

      return yield* _(self.toDomain(doc))
    })
  }

  save(session: FollowUpSession): Effect.Effect<void, DbError, never> {
    const self = this

    return Effect.gen(function* (_) {
      const data = session.toPrimitives()

      yield* _(
        Effect.tryPromise({
          catch: makeDbError,
          try: () =>
            self.sessionModel
              .findOneAndUpdate(
                { _id: new Types.ObjectId(data.id) } as any,
                formatPersistence({
                  calendarEventId: data.calendarEventId,
                  cohort: new Types.ObjectId(data.cohortId),
                  createdAt: data.createdAt,
                  endAt: data.endAt,
                  meetingLink: data.meetingLink,
                  modulePrerequisite: data.modulePrerequisiteId
                    ? new Types.ObjectId(data.modulePrerequisiteId)
                    : undefined,
                  replayAvailable: data.replayAvailable,
                  replayUrl: data.replayUrl,
                  scheduledAt: data.scheduledAt,
                  status: data.status,
                  title: data.title,
                  updatedAt: data.updatedAt,
                }),
                { new: true, upsert: true },
              )
              .exec(),
        }),
      )

      const events = session.pullDomainEvents()
      events.forEach((event) => self.eventBus.publish(event))
    })
  }

  softDelete(sessionId: string): Effect.Effect<void, DbError, never> {
    const self = this

    return Effect.gen(function* (_) {
      yield* _(
        Effect.tryPromise({
          catch: makeDbError,
          try: () =>
            self.sessionModel
              .findOneAndUpdate({ _id: new Types.ObjectId(sessionId) } as any, {
                $set: { deletedAt: new Date() },
              })
              .exec(),
        }),
      )
    })
  }

  private toDomain(doc: FollowUpSessionDocument): FollowUpSessionFactoryResult {
    return FollowUpSession.create({
      calendarEventId: (doc as any).calendarEventId,
      cohortId: doc.cohort.toString(),
      createdAt: doc.createdAt,
      endAt: (doc as any).endAt,
      id: (doc as any)._id.toString(),
      meetingLink: (doc as any).meetingLink,
      modulePrerequisiteId: doc.modulePrerequisite?.toString(),
      replayAvailable: doc.replayAvailable,
      replayUrl: doc.replayUrl,
      scheduledAt: doc.scheduledAt,
      status: doc.status as FollowUpSessionStatus,
      title: doc.title,
      updatedAt: doc.updatedAt,
    })
  }
}
