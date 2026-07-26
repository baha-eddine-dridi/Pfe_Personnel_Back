import { Effect, Exit } from "effect"
import { Types } from "mongoose"

import { FollowUpSession } from "../../../../domain/follow_up_session/follow-up-session"
import { MarkAttendanceCommand } from "./mark-attendance.command"
import { MarkAttendanceHandler } from "./mark-attendance.handler"

const createMockSession = async (overrides: Record<string, any> = {}) => {
  return Effect.runPromise(
    FollowUpSession.create({
      cohortId: new Types.ObjectId().toString(),
      id: new Types.ObjectId().toString(),
      scheduledAt: new Date("2026-04-15T10:00:00Z"),
      status: "scheduled",
      title: "Module 1 Review",
      ...overrides,
    }),
  )
}

describe("MarkAttendanceHandler", () => {
  let handler: MarkAttendanceHandler
  let sessionRepository: any
  let attendanceRepository: any

  beforeEach(() => {
    sessionRepository = {
      findById: jest.fn(),
    }
    attendanceRepository = {
      findBySessionAndStudent: jest.fn(),
      save: jest.fn().mockReturnValue(Effect.succeed(undefined)),
    }

    handler = new MarkAttendanceHandler(sessionRepository, attendanceRepository)
  })

  describe("happy path", () => {
    it("should mark student as present", async () => {
      const session = await createMockSession()
      sessionRepository.findById.mockReturnValue(Effect.succeed(session))
      attendanceRepository.findBySessionAndStudent.mockReturnValue(
        Effect.succeed(null),
      )

      const studentId = new Types.ObjectId().toString()
      const command = new MarkAttendanceCommand(
        session.id,
        studentId,
        "present",
      )
      const effect = await handler.execute(command)
      const result = await Effect.runPromise(effect)

      expect(result.status).toBe("present")
      expect(result.studentId).toBe(studentId)
      expect(result.sessionId).toBe(session.id)
    })

    it("should mark student as absent", async () => {
      const session = await createMockSession()
      sessionRepository.findById.mockReturnValue(Effect.succeed(session))
      attendanceRepository.findBySessionAndStudent.mockReturnValue(
        Effect.succeed(null),
      )

      const studentId = new Types.ObjectId().toString()
      const command = new MarkAttendanceCommand(session.id, studentId, "absent")
      const effect = await handler.execute(command)
      const result = await Effect.runPromise(effect)

      expect(result.status).toBe("absent")
    })

    it("should persist via repository", async () => {
      const session = await createMockSession()
      sessionRepository.findById.mockReturnValue(Effect.succeed(session))
      attendanceRepository.findBySessionAndStudent.mockReturnValue(
        Effect.succeed(null),
      )

      const command = new MarkAttendanceCommand(
        session.id,
        new Types.ObjectId().toString(),
        "present",
      )
      const effect = await handler.execute(command)
      await Effect.runPromise(effect)

      expect(attendanceRepository.save).toHaveBeenCalledTimes(1)
    })

    it("should emit FollowUpAttendanceMarkedEvent", async () => {
      const session = await createMockSession()
      sessionRepository.findById.mockReturnValue(Effect.succeed(session))
      attendanceRepository.findBySessionAndStudent.mockReturnValue(
        Effect.succeed(null),
      )

      const command = new MarkAttendanceCommand(
        session.id,
        new Types.ObjectId().toString(),
        "present",
      )
      const effect = await handler.execute(command)
      await Effect.runPromise(effect)

      const savedRecord = attendanceRepository.save.mock.calls[0][0]
      const events = savedRecord.pullDomainEvents()
      expect(events).toHaveLength(1)
      expect(events[0].eventName).toBe("FollowUpAttendanceMarked")
    })
  })

  describe("failure cases", () => {
    it("should fail when session does not exist", async () => {
      sessionRepository.findById.mockReturnValue(Effect.succeed(null))

      const command = new MarkAttendanceCommand(
        "nonexistent-id",
        new Types.ObjectId().toString(),
        "present",
      )
      const effect = await handler.execute(command)
      const exit = await Effect.runPromiseExit(effect)

      expect(Exit.isFailure(exit)).toBe(true)
      expect(attendanceRepository.save).not.toHaveBeenCalled()
    })
  })
})
