import { Effect, Exit } from "effect"
import { Types } from "mongoose"

import { Cohort } from "../../../../domain/cohort/cohort"
import { DeleteCohortCommand } from "./delete-cohort.command"
import { DeleteCohortHandler } from "./delete-cohort.handler"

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

describe("DeleteCohortHandler", () => {
  let handler: DeleteCohortHandler
  let cohortRepository: any

  beforeEach(() => {
    cohortRepository = {
      findById: jest.fn(),
      softDelete: jest.fn().mockReturnValue(Effect.succeed(undefined)),
    }

    handler = new DeleteCohortHandler(cohortRepository)
  })

  describe("happy path", () => {
    it("should soft-delete an existing cohort", async () => {
      const cohort = await createMockCohort()
      cohortRepository.findById.mockReturnValue(Effect.succeed(cohort))

      const command = new DeleteCohortCommand(cohort.id)
      const effect = await handler.execute(command)
      const result = await Effect.runPromise(effect)

      expect(result.cohortId).toBe(cohort.id)
      expect(cohortRepository.softDelete).toHaveBeenCalledWith(cohort.id)
    })
  })

  describe("failure cases", () => {
    it("should fail when cohort does not exist", async () => {
      cohortRepository.findById.mockReturnValue(Effect.succeed(null))

      const command = new DeleteCohortCommand("nonexistent-id")
      const effect = await handler.execute(command)
      const exit = await Effect.runPromiseExit(effect)

      expect(Exit.isFailure(exit)).toBe(true)
      expect(cohortRepository.softDelete).not.toHaveBeenCalled()
    })
  })
})
