import { Injectable } from "@nestjs/common"
import { EventBus } from "@nestjs/cqrs"
import { InjectModel } from "@nestjs/mongoose"
import { Effect } from "effect"
import { Model, Types } from "mongoose"

import { AttendanceRecord as AttendanceRecordDocument } from "../../../database/mongodb/models/attendance-record"
import {
  AttendanceRecord,
  AttendanceRecordDetailsValidationError,
  AttendanceRecordFactoryResult,
  AttendanceStatus,
} from "../../domain/follow_up_session/attendance-record"
import { formatPersistence } from "../../utils/format-persistence"
import { DbError, makeDbError } from "../../utils/types"

type AttendanceRecordModelType = Model<AttendanceRecordDocument>

@Injectable()
export class AttendanceRecordRepository {
  constructor(
    @InjectModel(AttendanceRecordDocument.name)
    private readonly attendanceModel: AttendanceRecordModelType,
    private readonly eventBus: EventBus,
  ) {}

  findAllBySession(
    sessionId: string,
  ): Effect.Effect<
    AttendanceRecord[],
    AttendanceRecordDetailsValidationError | DbError,
    never
  > {
    const self = this

    return Effect.gen(function* (_) {
      const docs = yield* _(
        Effect.tryPromise({
          catch: makeDbError,
          try: () =>
            self.attendanceModel
              .find({ followUpSession: new Types.ObjectId(sessionId) } as any)
              .sort({ markedAt: 1 })
              .exec(),
        }),
      )

      return yield* _(Effect.all(docs.map((d) => self.toDomain(d))))
    })
  }

  findBySessionAndStudent(
    sessionId: string,
    studentId: string,
  ): Effect.Effect<
    AttendanceRecord | null,
    AttendanceRecordDetailsValidationError | DbError,
    never
  > {
    const self = this

    return Effect.gen(function* (_) {
      const doc = yield* _(
        Effect.tryPromise({
          catch: makeDbError,
          try: () =>
            self.attendanceModel
              .findOne({
                followUpSession: new Types.ObjectId(sessionId),
                student: new Types.ObjectId(studentId),
              } as any)
              .exec(),
        }),
      )

      if (!doc) return null

      return yield* _(self.toDomain(doc))
    })
  }

  save(record: AttendanceRecord): Effect.Effect<void, DbError, never> {
    const self = this

    return Effect.gen(function* (_) {
      const data = record.toPrimitives()

      yield* _(
        Effect.tryPromise({
          catch: makeDbError,
          try: () =>
            self.attendanceModel
              .findOneAndUpdate(
                { _id: new Types.ObjectId(data.id) } as any,
                formatPersistence({
                  createdAt: data.createdAt,
                  followUpSession: new Types.ObjectId(data.followUpSessionId),
                  markedAt: data.markedAt,
                  status: data.status,
                  student: new Types.ObjectId(data.studentId),
                }),
                { new: true, upsert: true },
              )
              .exec(),
        }),
      )

      const events = record.pullDomainEvents()
      events.forEach((event) => self.eventBus.publish(event))
    })
  }

  private toDomain(
    doc: AttendanceRecordDocument,
  ): AttendanceRecordFactoryResult {
    return AttendanceRecord.create({
      createdAt: doc.createdAt,
      followUpSessionId: doc.followUpSession.toString(),
      id: doc._id.toString(),
      markedAt: doc.markedAt,
      status: doc.status as AttendanceStatus,
      studentId: doc.student.toString(),
    })
  }
}
