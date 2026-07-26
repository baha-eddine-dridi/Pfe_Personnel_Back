import { Effect, Exit } from "effect"
import { Types } from "mongoose"

import { Cohort } from "../../../../domain/cohort/cohort"
import { CohortNotFoundError } from "../../../../domain/cohort/errors/cohort-not-found"
import { UpdateCohortCommand } from "./update-cohort.command"
import { UpdateCohortHandler } from "./update-cohort.handler"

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

describe("UpdateCohortHandler", () => {
  let handler: UpdateCohortHandler
  let cohortRepository: any

  beforeEach(() => {
    cohortRepository = {
      findById: jest.fn(),
      save: jest.fn().mockReturnValue(Effect.succeed(undefined)),
    }

    handler = new UpdateCohortHandler(cohortRepository)
  })

  describe("happy path", () => {
    it("should update cohort name", async () => {
      const cohort = await createMockCohort()
      cohortRepository.findById.mockReturnValue(Effect.succeed(cohort))

      const command = new UpdateCohortCommand(cohort.id, "New Name")
      const effect = await handler.execute(command)
      const result = await Effect.runPromise(effect)

      expect(result.name).toBe("New Name")
      expect(result.cohortId).toBe(cohort.id)
    })

    it("should update cohort startDate", async () => {
      const cohort = await createMockCohort()
      cohortRepository.findById.mockReturnValue(Effect.succeed(cohort))

      const newDate = new Date("2026-04-01")
      const command = new UpdateCohortCommand(cohort.id, undefined, newDate)
      const effect = await handler.execute(command)
      const result = await Effect.runPromise(effect)

      expect(result.startDate).toEqual(newDate)
    })

    it("should preserve unchanged fields", async () => {
      const cohort = await createMockCohort()
      cohortRepository.findById.mockReturnValue(Effect.succeed(cohort))

      const command = new UpdateCohortCommand(cohort.id, "New Name")
      const effect = await handler.execute(command)
      await Effect.runPromise(effect)

      const savedCohort = cohortRepository.save.mock.calls[0][0]
      expect(savedCohort.toPrimitives().startDate).toEqual(
        cohort.toPrimitives().startDate,
      )
    })

    it("should persist via repository", async () => {
      const cohort = await createMockCohort()
      cohortRepository.findById.mockReturnValue(Effect.succeed(cohort))

      const command = new UpdateCohortCommand(cohort.id, "Updated")
      const effect = await handler.execute(command)
      await Effect.runPromise(effect)

      expect(cohortRepository.save).toHaveBeenCalledTimes(1)
    })
  })

  describe("failure cases", () => {
    it("should fail when cohort does not exist", async () => {
      cohortRepository.findById.mockReturnValue(Effect.succeed(null))

      const command = new UpdateCohortCommand("nonexistent-id", "Title")
      const effect = await handler.execute(command)
      const exit = await Effect.runPromiseExit(effect)

      expect(Exit.isFailure(exit)).toBe(true)
      expect(cohortRepository.save).not.toHaveBeenCalled()
    })
  })
})
