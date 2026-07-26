import { Effect, Exit } from "effect"
import { Types } from "mongoose"

import { FollowUpSession } from "../../../../domain/follow_up_session/follow-up-session"
import { MakeReplayAvailableCommand } from "./make-replay-available.command"
import { MakeReplayAvailableHandler } from "./make-replay-available.handler"

const createMockSession = async (overrides: Record<string, any> = {}) => {
  return Effect.runPromise(
    FollowUpSession.create({
      cohortId: new Types.ObjectId().toString(),
      id: new Types.ObjectId().toString(),
      scheduledAt: new Date("2026-04-15T10:00:00Z"),
      status: "completed",
      title: "Module 1 Review",
      ...overrides,
    }),
  )
}

describe("MakeReplayAvailableHandler", () => {
  let handler: MakeReplayAvailableHandler
  let sessionRepository: any

  beforeEach(() => {
    sessionRepository = {
      findById: jest.fn(),
      save: jest.fn().mockReturnValue(Effect.succeed(undefined)),
    }

    handler = new MakeReplayAvailableHandler(sessionRepository)
  })

  describe("happy path", () => {
    it("should make replay available", async () => {
      const session = await createMockSession()
      sessionRepository.findById.mockReturnValue(Effect.succeed(session))

      const command = new MakeReplayAvailableCommand(
        session.id,
        "https://meet.google.com/recordings/abc123",
      )
      const effect = await handler.execute(command)
      const result = await Effect.runPromise(effect)

      expect(result.replayAvailable).toBe(true)
      expect(result.replayUrl).toBe("https://meet.google.com/recordings/abc123")
    })

    it("should emit FollowUpReplayMadeAvailableEvent", async () => {
      const session = await createMockSession()
      sessionRepository.findById.mockReturnValue(Effect.succeed(session))

      const command = new MakeReplayAvailableCommand(
        session.id,
        "https://example.com/replay",
      )
      const effect = await handler.execute(command)
      await Effect.runPromise(effect)

      const savedSession = sessionRepository.save.mock
        .calls[0][0] as FollowUpSession
      const events = savedSession.pullDomainEvents()
      expect(events.map((event) => event.eventName)).toContain(
        "FollowUpReplayMadeAvailable",
      )
    })

    it("should persist via repository", async () => {
      const session = await createMockSession()
      sessionRepository.findById.mockReturnValue(Effect.succeed(session))

      const command = new MakeReplayAvailableCommand(
        session.id,
        "https://example.com/replay",
      )
      const effect = await handler.execute(command)
      await Effect.runPromise(effect)

      expect(sessionRepository.save).toHaveBeenCalledTimes(1)
    })
  })

  describe("failure cases", () => {
    it("should fail when session does not exist", async () => {
      sessionRepository.findById.mockReturnValue(Effect.succeed(null))

      const command = new MakeReplayAvailableCommand(
        "nonexistent-id",
        "https://example.com/replay",
      )
      const effect = await handler.execute(command)
      const exit = await Effect.runPromiseExit(effect)

      expect(Exit.isFailure(exit)).toBe(true)
      expect(sessionRepository.save).not.toHaveBeenCalled()
    })
  })
})
