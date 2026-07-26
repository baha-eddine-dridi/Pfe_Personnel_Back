import { Effect, Exit } from "effect"
import { Types } from "mongoose"

import { Cohort } from "../../../../domain/cohort/cohort"
import { InstructorRemovedFromCohortEvent } from "../../../../domain/cohort/events/cohort.events"
import { RemoveCohortInstructorCommand } from "./remove-cohort-instructor.command"
import { RemoveCohortInstructorHandler } from "./remove-cohort-instructor.handler"

const createMockCohort = async (overrides: Record<string, any> = {}) => {
  return Effect.runPromise(
    Cohort.create({
      courseId: new Types.ObjectId().toString(),
      id: new Types.ObjectId().toString(),
      instructorsCount: 1,
      name: "Cohort March 2026",
      startDate: new Date("2026-03-01"),
      status: "ongoing",
      ...overrides,
    }),
  )
}

describe("RemoveCohortInstructorHandler", () => {
  let handler: RemoveCohortInstructorHandler
  let cohortRepository: any
  let cohortInstructorRepository: any

  beforeEach(() => {
    cohortRepository = {
      findById: jest.fn(),
      save: jest.fn().mockReturnValue(Effect.succeed(undefined)),
    }

    cohortInstructorRepository = {
      softDelete: jest.fn(),
    }

    handler = new RemoveCohortInstructorHandler(
      cohortRepository,
      cohortInstructorRepository,
    )
  })

  describe("happy path", () => {
    it("should remove instructor from cohort", async () => {
      const cohort = await createMockCohort()
      const userId = new Types.ObjectId().toString()
      cohortRepository.findById.mockReturnValue(Effect.succeed(cohort))
      cohortInstructorRepository.softDelete.mockReturnValue(
        Effect.succeed(true),
      )

      const command = new RemoveCohortInstructorCommand(cohort.id, userId)
      const effect = await handler.execute(command)
      const result = await Effect.runPromise(effect)

      expect(result.cohortId).toBe(cohort.id)
      expect(result.userId).toBe(userId)
    })

    it("should decrement instructorsCount", async () => {
      const cohort = await createMockCohort()
      const userId = new Types.ObjectId().toString()
      cohortRepository.findById.mockReturnValue(Effect.succeed(cohort))
      cohortInstructorRepository.softDelete.mockReturnValue(
        Effect.succeed(true),
      )

      const command = new RemoveCohortInstructorCommand(cohort.id, userId)
      const effect = await handler.execute(command)
      await Effect.runPromise(effect)

      const savedCohort = cohortRepository.save.mock.calls[0][0]
      expect(savedCohort.toPrimitives().instructorsCount).toBe(0)
    })
  })

  describe("domain events", () => {
    it("should emit InstructorRemovedFromCohortEvent via aggregate", async () => {
      const cohort = await createMockCohort()
      const userId = new Types.ObjectId().toString()
      cohortRepository.findById.mockReturnValue(Effect.succeed(cohort))
      cohortInstructorRepository.softDelete.mockReturnValue(
        Effect.succeed(true),
      )

      const command = new RemoveCohortInstructorCommand(cohort.id, userId)
      const effect = await handler.execute(command)
      await Effect.runPromise(effect)

      const savedCohort = cohortRepository.save.mock.calls[0][0]
      const events = savedCohort.domainEvents
      expect(events).toHaveLength(1)
      expect(events[0]).toBeInstanceOf(InstructorRemovedFromCohortEvent)
      expect(events[0].instructorId).toBe(userId)
    })
  })

  describe("failure cases", () => {
    it("should fail when cohort does not exist", async () => {
      cohortRepository.findById.mockReturnValue(Effect.succeed(null))

      const command = new RemoveCohortInstructorCommand(
        "nonexistent-id",
        "user-id",
      )
      const effect = await handler.execute(command)
      const exit = await Effect.runPromiseExit(effect)

      expect(Exit.isFailure(exit)).toBe(true)
    })

    it("should fail when instructor is not assigned", async () => {
      const cohort = await createMockCohort()
      const userId = new Types.ObjectId().toString()
      cohortRepository.findById.mockReturnValue(Effect.succeed(cohort))
      cohortInstructorRepository.softDelete.mockReturnValue(
        Effect.succeed(false),
      )

      const command = new RemoveCohortInstructorCommand(cohort.id, userId)
      const effect = await handler.execute(command)
      const exit = await Effect.runPromiseExit(effect)

      expect(Exit.isFailure(exit)).toBe(true)
      expect(cohortRepository.save).not.toHaveBeenCalled()
    })
  })
})
