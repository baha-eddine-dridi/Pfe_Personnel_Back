import { Inject } from "@nestjs/common"
import { CommandHandler, ICommandHandler } from "@nestjs/cqrs"
import { Effect } from "effect"
import { Types } from "mongoose"
import { Repositories } from "src/utils/constants"

import { AttendanceRecord } from "../../../../domain/follow_up_session/attendance-record"
import { FollowUpSessionNotFoundError } from "../../../../domain/follow_up_session/errors/follow-up-session-not-found"
import type { AttendanceRecordRepository } from "../../../../infrastructure/follow_up_session/attendance-record.repository"
import type { FollowUpSessionRepository } from "../../../../infrastructure/follow_up_session/follow-up-session.repository"
import { MarkAttendanceCommand } from "./mark-attendance.command"

@CommandHandler(MarkAttendanceCommand)
export class MarkAttendanceHandler implements ICommandHandler<MarkAttendanceCommand> {
  constructor(
    @Inject(Repositories.FOLLOW_UP_SESSION)
    private readonly sessionRepository: FollowUpSessionRepository,
    @Inject(Repositories.ATTENDANCE_RECORD)
    private readonly attendanceRepository: AttendanceRecordRepository,
  ) {}

  async execute(command: MarkAttendanceCommand) {
    const self = this

    return Effect.gen(function* (_) {
      const session = yield* _(
        self.sessionRepository.findById(command.sessionId),
      )

      if (!session) {
        return yield* _(
          Effect.fail(
            new FollowUpSessionNotFoundError({ sessionId: command.sessionId }),
          ),
        )
      }

      // Check if a record already exists for this student/session combo
      const existing = yield* _(
        self.attendanceRepository.findBySessionAndStudent(
          command.sessionId,
          command.studentId,
        ),
      )

      if (existing) {
        // Update existing (re-create with same id — upsert pattern)
        const updated = yield* _(
          AttendanceRecord.create({
            followUpSessionId: command.sessionId,
            id: existing.id,
            status: command.status,
            studentId: command.studentId,
          }),
        )
        yield* _(self.attendanceRepository.save(updated))

        const data = updated.toPrimitives()
        return {
          markedAt: data.markedAt,
          recordId: data.id,
          sessionId: data.followUpSessionId,
          status: data.status,
          studentId: data.studentId,
        }
      }

      const record = yield* _(
        AttendanceRecord.create({
          followUpSessionId: command.sessionId,
          id: new Types.ObjectId().toString(),
          status: command.status,
          studentId: command.studentId,
        }),
      )

      yield* _(self.attendanceRepository.save(record))

      const data = record.toPrimitives()
      return {
        markedAt: data.markedAt,
        recordId: data.id,
        sessionId: data.followUpSessionId,
        status: data.status,
        studentId: data.studentId,
      }
    })
  }
}
