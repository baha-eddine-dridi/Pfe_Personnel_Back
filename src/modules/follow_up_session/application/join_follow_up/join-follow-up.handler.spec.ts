import { Effect, Exit } from "effect"
import { Types } from "mongoose"

import { FollowUpSession } from "../../../../domain/follow_up_session/follow-up-session"
import { JoinFollowUpCommand } from "./join-follow-up.command"
import { JoinFollowUpHandler } from "./join-follow-up.handler"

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

describe("JoinFollowUpHandler", () => {
  let handler: JoinFollowUpHandler
  let sessionRepository: any
  let progressRepository: any

  beforeEach(() => {
    sessionRepository = {
      findById: jest.fn(),
    }
    progressRepository = {
      findModuleProgress: jest.fn(),
    }

    handler = new JoinFollowUpHandler(sessionRepository, progressRepository)
  })

  describe("happy path", () => {
    it("should allow joining when no prerequisite is set", async () => {
      const session = await createMockSession()
      sessionRepository.findById.mockReturnValue(Effect.succeed(session))

      const userId = new Types.ObjectId().toString()
      const command = new JoinFollowUpCommand(session.id, userId)
      const effect = await handler.execute(command)
      const result = await Effect.runPromise(effect)

      expect(result.allowed).toBe(true)
      expect(result.sessionId).toBe(session.id)
    })

    it("should allow joining when prerequisite module is completed", async () => {
      const moduleId = new Types.ObjectId().toString()
      const session = await createMockSession({
        modulePrerequisiteId: moduleId,
      })
      sessionRepository.findById.mockReturnValue(Effect.succeed(session))

      const mockModuleProgress = { isCompleted: () => true }
      progressRepository.findModuleProgress.mockReturnValue(
        Effect.succeed(mockModuleProgress),
      )

      const userId = new Types.ObjectId().toString()
      const command = new JoinFollowUpCommand(session.id, userId)
      const effect = await handler.execute(command)
      const result = await Effect.runPromise(effect)

      expect(result.allowed).toBe(true)
      expect(progressRepository.findModuleProgress).toHaveBeenCalledWith(
        userId,
        moduleId,
      )
    })
  })

  describe("failure cases", () => {
    it("should fail when session does not exist", async () => {
      sessionRepository.findById.mockReturnValue(Effect.succeed(null))

      const command = new JoinFollowUpCommand(
        "nonexistent-id",
        new Types.ObjectId().toString(),
      )
      const effect = await handler.execute(command)
      const exit = await Effect.runPromiseExit(effect)

      expect(Exit.isFailure(exit)).toBe(true)
    })

    it("should fail when prerequisite module is not completed", async () => {
      const moduleId = new Types.ObjectId().toString()
      const session = await createMockSession({
        modulePrerequisiteId: moduleId,
      })
      sessionRepository.findById.mockReturnValue(Effect.succeed(session))

      const mockModuleProgress = { isCompleted: () => false }
      progressRepository.findModuleProgress.mockReturnValue(
        Effect.succeed(mockModuleProgress),
      )

      const userId = new Types.ObjectId().toString()
      const command = new JoinFollowUpCommand(session.id, userId)
      const effect = await handler.execute(command)
      const exit = await Effect.runPromiseExit(effect)

      expect(Exit.isFailure(exit)).toBe(true)
    })

    it("should fail when no module progress found for prerequisite", async () => {
      const moduleId = new Types.ObjectId().toString()
      const session = await createMockSession({
        modulePrerequisiteId: moduleId,
      })
      sessionRepository.findById.mockReturnValue(Effect.succeed(session))

      progressRepository.findModuleProgress.mockReturnValue(
        Effect.succeed(null),
      )

      const userId = new Types.ObjectId().toString()
      const command = new JoinFollowUpCommand(session.id, userId)
      const effect = await handler.execute(command)
      const exit = await Effect.runPromiseExit(effect)

      expect(Exit.isFailure(exit)).toBe(true)
    })
  })
})
