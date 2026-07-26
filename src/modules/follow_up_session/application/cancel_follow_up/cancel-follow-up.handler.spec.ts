import { Effect, Exit } from "effect"
import { Types } from "mongoose"

import { FollowUpSession } from "../../../../domain/follow_up_session/follow-up-session"
import { CancelFollowUpCommand } from "./cancel-follow-up.command"
import { CancelFollowUpHandler } from "./cancel-follow-up.handler"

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

describe("CancelFollowUpHandler", () => {
  let handler: CancelFollowUpHandler
  let sessionRepository: any

  beforeEach(() => {
    sessionRepository = {
      findById: jest.fn(),
      save: jest.fn().mockReturnValue(Effect.succeed(undefined)),
      softDelete: jest.fn().mockReturnValue(Effect.succeed(undefined)),
    }

    handler = new CancelFollowUpHandler(sessionRepository, {
      deleteEvent: jest.fn().mockResolvedValue(undefined),
    } as any)
  })

  describe("happy path", () => {
    it("should cancel a follow-up session", async () => {
      const session = await createMockSession()
      sessionRepository.findById.mockReturnValue(Effect.succeed(session))

      const command = new CancelFollowUpCommand(session.id)
      const effect = await handler.execute(command)
      const result = await Effect.runPromise(effect)

      expect(result.status).toBe("cancelled")
      expect(result.sessionId).toBe(session.id)
    })

    it("should emit FollowUpSessionCancelledEvent", async () => {
      const session = await createMockSession()
      sessionRepository.findById.mockReturnValue(Effect.succeed(session))

      const command = new CancelFollowUpCommand(session.id)
      const effect = await handler.execute(command)
      await Effect.runPromise(effect)

      const savedSession = sessionRepository.save.mock
        .calls[0][0] as FollowUpSession
      const events = savedSession.pullDomainEvents()
      expect(events).toHaveLength(1)
      expect(events[0].eventName).toBe("FollowUpSessionCancelled")
    })

    it("should soft-delete via repository", async () => {
      const session = await createMockSession()
      sessionRepository.findById.mockReturnValue(Effect.succeed(session))

      const command = new CancelFollowUpCommand(session.id)
      const effect = await handler.execute(command)
      await Effect.runPromise(effect)

      expect(sessionRepository.softDelete).toHaveBeenCalledWith(session.id)
    })
  })

  describe("failure cases", () => {
    it("should fail when session does not exist", async () => {
      sessionRepository.findById.mockReturnValue(Effect.succeed(null))

      const command = new CancelFollowUpCommand("nonexistent-id")
      const effect = await handler.execute(command)
      const exit = await Effect.runPromiseExit(effect)

      expect(Exit.isFailure(exit)).toBe(true)
      expect(sessionRepository.save).not.toHaveBeenCalled()
    })

    it("should fail when session is already cancelled", async () => {
      const session = await createMockSession({ status: "cancelled" })
      sessionRepository.findById.mockReturnValue(Effect.succeed(session))

      const command = new CancelFollowUpCommand(session.id)
      const effect = await handler.execute(command)
      const exit = await Effect.runPromiseExit(effect)

      expect(Exit.isFailure(exit)).toBe(true)
      expect(sessionRepository.save).not.toHaveBeenCalled()
    })
  })
})
