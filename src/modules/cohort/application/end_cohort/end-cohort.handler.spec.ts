import { Effect, Exit } from "effect"
import { Types } from "mongoose"

import { Cohort } from "../../../../domain/cohort/cohort"
import { CohortCompletedEvent } from "../../../../domain/cohort/events/cohort.events"
import { EndCohortCommand } from "./end-cohort.command"
import { EndCohortHandler } from "./end-cohort.handler"

const createMockCohort = async (overrides: Record<string, any> = {}) => {
  return Effect.runPromise(
    Cohort.create({
      courseId: new Types.ObjectId().toString(),
      id: new Types.ObjectId().toString(),
      name: "Cohort March 2026",
      startDate: new Date("2026-03-01"),
      status: "ongoing",
      ...overrides,
    }),
  )
}

describe("EndCohortHandler", () => {
  let handler: EndCohortHandler
  let cohortRepository: any

  beforeEach(() => {
    cohortRepository = {
      findById: jest.fn(),
      save: jest.fn().mockReturnValue(Effect.succeed(undefined)),
    }

    handler = new EndCohortHandler(cohortRepository)
  })

  describe("happy path", () => {
    it("should end an ongoing cohort", async () => {
      const cohort = await createMockCohort()
      cohortRepository.findById.mockReturnValue(Effect.succeed(cohort))

      const command = new EndCohortCommand(cohort.id)
      const effect = await handler.execute(command)
      const result = await Effect.runPromise(effect)

      expect(result.status).toBe("finished")
      expect(result.cohortId).toBe(cohort.id)
    })

    it("should persist the ended cohort", async () => {
      const cohort = await createMockCohort()
      cohortRepository.findById.mockReturnValue(Effect.succeed(cohort))

      const command = new EndCohortCommand(cohort.id)
      const effect = await handler.execute(command)
      await Effect.runPromise(effect)

      const savedCohort = cohortRepository.save.mock.calls[0][0]
      expect(savedCohort.toPrimitives().status).toBe("finished")
    })
  })

  describe("domain events", () => {
    it("should emit CohortCompletedEvent via aggregate", async () => {
      const cohort = await createMockCohort()
      cohortRepository.findById.mockReturnValue(Effect.succeed(cohort))

      const command = new EndCohortCommand(cohort.id)
      const effect = await handler.execute(command)
      await Effect.runPromise(effect)

      const savedCohort = cohortRepository.save.mock.calls[0][0]
      const events = savedCohort.domainEvents
      expect(events).toHaveLength(1)
      expect(events[0]).toBeInstanceOf(CohortCompletedEvent)
      expect(events[0].cohortId).toBe(cohort.id)
    })
  })

  describe("failure cases", () => {
    it("should fail when cohort does not exist", async () => {
      cohortRepository.findById.mockReturnValue(Effect.succeed(null))

      const command = new EndCohortCommand("nonexistent-id")
      const effect = await handler.execute(command)
      const exit = await Effect.runPromiseExit(effect)

      expect(Exit.isFailure(exit)).toBe(true)
      expect(cohortRepository.save).not.toHaveBeenCalled()
    })

    it("should fail when cohort is already finished", async () => {
      const cohort = await createMockCohort({ status: "finished" })
      cohortRepository.findById.mockReturnValue(Effect.succeed(cohort))

      const command = new EndCohortCommand(cohort.id)
      const effect = await handler.execute(command)
      const exit = await Effect.runPromiseExit(effect)

      expect(Exit.isFailure(exit)).toBe(true)
      expect(cohortRepository.save).not.toHaveBeenCalled()
    })
  })
})
