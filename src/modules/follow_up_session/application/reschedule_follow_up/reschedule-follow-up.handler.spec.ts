import { Effect, Exit } from "effect"
import { Types } from "mongoose"

import { FollowUpSession } from "../../../../domain/follow_up_session/follow-up-session"
import { RescheduleFollowUpCommand } from "./reschedule-follow-up.command"
import { RescheduleFollowUpHandler } from "./reschedule-follow-up.handler"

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

describe("RescheduleFollowUpHandler", () => {
  let handler: RescheduleFollowUpHandler
  let sessionRepository: any

  beforeEach(() => {
    sessionRepository = {
      findById: jest.fn(),
      save: jest.fn().mockReturnValue(Effect.succeed(undefined)),
    }

    handler = new RescheduleFollowUpHandler(sessionRepository, {
      updateEvent: jest.fn().mockResolvedValue(undefined),
    } as any)
  })

  describe("happy path", () => {
    it("should reschedule a follow-up session", async () => {
      const session = await createMockSession()
      sessionRepository.findById.mockReturnValue(Effect.succeed(session))

      const newDate = new Date("2026-05-01T14:00:00Z")
      const command = new RescheduleFollowUpCommand(session.id, newDate)
      const effect = await handler.execute(command)
      const result = await Effect.runPromise(effect)

      expect(result.scheduledAt).toEqual(newDate)
      expect(result.sessionId).toBe(session.id)
    })

    it("should emit FollowUpSessionRescheduledEvent", async () => {
      const session = await createMockSession()
      sessionRepository.findById.mockReturnValue(Effect.succeed(session))

      const newDate = new Date("2026-05-01T14:00:00Z")
      const command = new RescheduleFollowUpCommand(session.id, newDate)
      const effect = await handler.execute(command)
      await Effect.runPromise(effect)

      const savedSession = sessionRepository.save.mock
        .calls[0][0] as FollowUpSession
      const events = savedSession.pullDomainEvents()
      expect(events).toHaveLength(1)
      expect(events[0].eventName).toBe("FollowUpSessionRescheduled")
    })

    it("should persist via repository", async () => {
      const session = await createMockSession()
      sessionRepository.findById.mockReturnValue(Effect.succeed(session))

      const command = new RescheduleFollowUpCommand(
        session.id,
        new Date("2026-05-01T14:00:00Z"),
      )
      const effect = await handler.execute(command)
      await Effect.runPromise(effect)

      expect(sessionRepository.save).toHaveBeenCalledTimes(1)
    })
  })

  describe("failure cases", () => {
    it("should fail when session does not exist", async () => {
      sessionRepository.findById.mockReturnValue(Effect.succeed(null))

      const command = new RescheduleFollowUpCommand(
        "nonexistent-id",
        new Date(),
      )
      const effect = await handler.execute(command)
      const exit = await Effect.runPromiseExit(effect)

      expect(Exit.isFailure(exit)).toBe(true)
      expect(sessionRepository.save).not.toHaveBeenCalled()
    })

    it("should fail when session is cancelled", async () => {
      const session = await createMockSession({ status: "cancelled" })
      sessionRepository.findById.mockReturnValue(Effect.succeed(session))

      const command = new RescheduleFollowUpCommand(session.id, new Date())
      const effect = await handler.execute(command)
      const exit = await Effect.runPromiseExit(effect)

      expect(Exit.isFailure(exit)).toBe(true)
      expect(sessionRepository.save).not.toHaveBeenCalled()
    })
  })
})
