import { Effect, Exit } from "effect"
import { Types } from "mongoose"

import { FollowUpSession } from "../../../../domain/follow_up_session/follow-up-session"
import { ScheduleFollowUpCommand } from "./schedule-follow-up.command"
import { ScheduleFollowUpHandler } from "./schedule-follow-up.handler"

describe("ScheduleFollowUpHandler", () => {
  let handler: ScheduleFollowUpHandler
  let sessionRepository: any

  beforeEach(() => {
    sessionRepository = {
      save: jest.fn().mockReturnValue(Effect.succeed(undefined)),
    }

    handler = new ScheduleFollowUpHandler(
      sessionRepository,
      {
        createEvent: jest.fn().mockResolvedValue({
          eventId: "evt-1",
          meetingLink: "https://meet.google.com/test",
        }),
      } as any,
      {
        find: jest.fn().mockReturnValue({
          select: () => ({
            lean: () => ({ exec: () => Promise.resolve([]) }),
          }),
        }),
      } as any,
      {
        find: jest.fn().mockReturnValue({
          select: () => ({
            lean: () => ({ exec: () => Promise.resolve([]) }),
          }),
        }),
      } as any,
      {
        find: jest.fn().mockReturnValue({
          select: () => ({
            lean: () => ({ exec: () => Promise.resolve([]) }),
          }),
        }),
      } as any,
      {
        updateOne: jest.fn().mockReturnValue({
          exec: () => Promise.resolve({ matchedCount: 1, modifiedCount: 1 }),
        }),
      } as any,
    )
  })

  describe("happy path", () => {
    it("should schedule a follow-up session", async () => {
      const command = new ScheduleFollowUpCommand(
        new Types.ObjectId().toString(),
        "Module 1 Review",
        new Date("2026-04-15T10:00:00Z"),
      )

      const effect = await handler.execute(command)
      const result = await Effect.runPromise(effect)

      expect(result.title).toBe("Module 1 Review")
      expect(result.cohortId).toBe(command.cohortId)
      expect(result.status).toBe("scheduled")
      expect(result.scheduledAt).toEqual(new Date("2026-04-15T10:00:00Z"))
    })

    it("should schedule with a module prerequisite", async () => {
      const moduleId = new Types.ObjectId().toString()
      const command = new ScheduleFollowUpCommand(
        new Types.ObjectId().toString(),
        "Advanced Review",
        new Date("2026-05-01T14:00:00Z"),
        undefined,
        undefined,
        moduleId,
      )

      const effect = await handler.execute(command)
      const result = await Effect.runPromise(effect)

      expect(result.modulePrerequisiteId).toBe(moduleId)
    })

    it("should persist via repository", async () => {
      const command = new ScheduleFollowUpCommand(
        new Types.ObjectId().toString(),
        "Session Title",
        new Date("2026-04-20T09:00:00Z"),
      )

      const effect = await handler.execute(command)
      await Effect.runPromise(effect)

      expect(sessionRepository.save).toHaveBeenCalledTimes(1)
    })

    it("should emit FollowUpSessionScheduledEvent", async () => {
      const command = new ScheduleFollowUpCommand(
        new Types.ObjectId().toString(),
        "Session Title",
        new Date("2026-04-20T09:00:00Z"),
      )

      const effect = await handler.execute(command)
      await Effect.runPromise(effect)

      const savedSession = sessionRepository.save.mock
        .calls[0][0] as FollowUpSession
      const events = savedSession.pullDomainEvents()
      expect(events).toHaveLength(1)
      expect(events[0].eventName).toBe("FollowUpSessionScheduled")
    })
  })

  describe("failure cases", () => {
    it("should fail with validation error when title is empty", async () => {
      const command = new ScheduleFollowUpCommand(
        new Types.ObjectId().toString(),
        "",
        new Date("2026-04-15T10:00:00Z"),
      )

      const effect = await handler.execute(command)
      const exit = await Effect.runPromiseExit(effect)

      expect(Exit.isFailure(exit)).toBe(true)
      expect(sessionRepository.save).not.toHaveBeenCalled()
    })
  })
})
