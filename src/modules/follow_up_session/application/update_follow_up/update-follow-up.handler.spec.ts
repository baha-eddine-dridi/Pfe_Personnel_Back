import { Effect, Exit } from "effect"
import { Types } from "mongoose"

import { FollowUpSession } from "../../../../domain/follow_up_session/follow-up-session"
import { UpdateFollowUpCommand } from "./update-follow-up.command"
import { UpdateFollowUpHandler } from "./update-follow-up.handler"

const createMockSession = async (overrides: Record<string, any> = {}) => {
  return Effect.runPromise(
    FollowUpSession.create({
      cohortId: new Types.ObjectId().toString(),
      id: new Types.ObjectId().toString(),
      scheduledAt: new Date("2026-04-15T10:00:00Z"),
      status: "scheduled",
      title: "Original Title",
      ...overrides,
    }),
  )
}

describe("UpdateFollowUpHandler", () => {
  let handler: UpdateFollowUpHandler
  let sessionRepository: any

  beforeEach(() => {
    sessionRepository = {
      findById: jest.fn(),
      save: jest.fn().mockReturnValue(Effect.succeed(undefined)),
    }

    handler = new UpdateFollowUpHandler(sessionRepository, {
      updateEvent: jest.fn().mockResolvedValue(undefined),
    } as any)
  })

  describe("happy path", () => {
    it("should update session title", async () => {
      const session = await createMockSession()
      sessionRepository.findById.mockReturnValue(Effect.succeed(session))

      const command = new UpdateFollowUpCommand(session.id, "New Title")
      const effect = await handler.execute(command)
      const result = await Effect.runPromise(effect)

      expect(result.title).toBe("New Title")
      expect(result.sessionId).toBe(session.id)
    })

    it("should update modulePrerequisiteId", async () => {
      const session = await createMockSession()
      sessionRepository.findById.mockReturnValue(Effect.succeed(session))

      const moduleId = new Types.ObjectId().toString()
      const command = new UpdateFollowUpCommand(
        session.id,
        undefined,
        undefined,
        moduleId,
      )
      const effect = await handler.execute(command)
      const result = await Effect.runPromise(effect)

      expect(result.modulePrerequisiteId).toBe(moduleId)
    })

    it("should clear modulePrerequisiteId when set to null", async () => {
      const moduleId = new Types.ObjectId().toString()
      const session = await createMockSession({
        modulePrerequisiteId: moduleId,
      })
      sessionRepository.findById.mockReturnValue(Effect.succeed(session))

      const command = new UpdateFollowUpCommand(
        session.id,
        undefined,
        undefined,
        null,
      )
      const effect = await handler.execute(command)
      const result = await Effect.runPromise(effect)

      expect(result.modulePrerequisiteId).toBeUndefined()
    })

    it("should persist via repository", async () => {
      const session = await createMockSession()
      sessionRepository.findById.mockReturnValue(Effect.succeed(session))

      const command = new UpdateFollowUpCommand(session.id, "Updated")
      const effect = await handler.execute(command)
      await Effect.runPromise(effect)

      expect(sessionRepository.save).toHaveBeenCalledTimes(1)
    })
  })

  describe("failure cases", () => {
    it("should fail when session does not exist", async () => {
      sessionRepository.findById.mockReturnValue(Effect.succeed(null))

      const command = new UpdateFollowUpCommand("nonexistent-id", "Title")
      const effect = await handler.execute(command)
      const exit = await Effect.runPromiseExit(effect)

      expect(Exit.isFailure(exit)).toBe(true)
      expect(sessionRepository.save).not.toHaveBeenCalled()
    })

    it("should fail when session is cancelled", async () => {
      const session = await createMockSession({ status: "cancelled" })
      sessionRepository.findById.mockReturnValue(Effect.succeed(session))

      const command = new UpdateFollowUpCommand(session.id, "New Title")
      const effect = await handler.execute(command)
      const exit = await Effect.runPromiseExit(effect)

      expect(Exit.isFailure(exit)).toBe(true)
      expect(sessionRepository.save).not.toHaveBeenCalled()
    })
  })
})
