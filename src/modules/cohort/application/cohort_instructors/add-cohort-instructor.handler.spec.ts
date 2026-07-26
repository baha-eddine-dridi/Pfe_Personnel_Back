import { Effect, Exit } from "effect"
import { Types } from "mongoose"

import { Cohort } from "../../../../domain/cohort/cohort"
import { InstructorAssignedToCohortEvent } from "../../../../domain/cohort/events/cohort.events"
import { AddCohortInstructorCommand } from "./add-cohort-instructor.command"
import { AddCohortInstructorHandler } from "./add-cohort-instructor.handler"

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

describe("AddCohortInstructorHandler", () => {
  let handler: AddCohortInstructorHandler
  let cohortRepository: any
  let cohortInstructorRepository: any

  beforeEach(() => {
    cohortRepository = {
      findById: jest.fn(),
      save: jest.fn().mockReturnValue(Effect.succeed(undefined)),
    }

    cohortInstructorRepository = {
      findByCohortAndInstructor: jest.fn(),
      save: jest.fn().mockReturnValue(Effect.succeed(undefined)),
    }

    handler = new AddCohortInstructorHandler(
      cohortRepository,
      cohortInstructorRepository,
    )
  })

  describe("happy path", () => {
    it("should assign instructor to cohort", async () => {
      const cohort = await createMockCohort()
      const userId = new Types.ObjectId().toString()
      cohortRepository.findById.mockReturnValue(Effect.succeed(cohort))
      cohortInstructorRepository.findByCohortAndInstructor.mockReturnValue(
        Effect.succeed(null),
      )

      const command = new AddCohortInstructorCommand(cohort.id, userId)
      const effect = await handler.execute(command)
      const result = await Effect.runPromise(effect)

      expect(result.cohortId).toBe(cohort.id)
      expect(result.userId).toBe(userId)
    })

    it("should increment instructorsCount", async () => {
      const cohort = await createMockCohort()
      const userId = new Types.ObjectId().toString()
      cohortRepository.findById.mockReturnValue(Effect.succeed(cohort))
      cohortInstructorRepository.findByCohortAndInstructor.mockReturnValue(
        Effect.succeed(null),
      )

      const command = new AddCohortInstructorCommand(cohort.id, userId)
      const effect = await handler.execute(command)
      await Effect.runPromise(effect)

      const savedCohort = cohortRepository.save.mock.calls[0][0]
      expect(savedCohort.toPrimitives().instructorsCount).toBe(1)
    })
  })

  describe("domain events", () => {
    it("should emit InstructorAssignedToCohortEvent via aggregate", async () => {
      const cohort = await createMockCohort()
      const userId = new Types.ObjectId().toString()
      cohortRepository.findById.mockReturnValue(Effect.succeed(cohort))
      cohortInstructorRepository.findByCohortAndInstructor.mockReturnValue(
        Effect.succeed(null),
      )

      const command = new AddCohortInstructorCommand(cohort.id, userId)
      const effect = await handler.execute(command)
      await Effect.runPromise(effect)

      const savedCohort = cohortRepository.save.mock.calls[0][0]
      const events = savedCohort.domainEvents
      expect(events).toHaveLength(1)
      expect(events[0]).toBeInstanceOf(InstructorAssignedToCohortEvent)
      expect(events[0].instructorId).toBe(userId)
    })
  })

  describe("failure cases", () => {
    it("should fail when cohort does not exist", async () => {
      cohortRepository.findById.mockReturnValue(Effect.succeed(null))

      const command = new AddCohortInstructorCommand(
        "nonexistent-id",
        "user-id",
      )
      const effect = await handler.execute(command)
      const exit = await Effect.runPromiseExit(effect)

      expect(Exit.isFailure(exit)).toBe(true)
    })

    it("should fail when instructor is already assigned", async () => {
      const cohort = await createMockCohort()
      const userId = new Types.ObjectId().toString()
      cohortRepository.findById.mockReturnValue(Effect.succeed(cohort))
      cohortInstructorRepository.findByCohortAndInstructor.mockReturnValue(
        Effect.succeed({ cohort: cohort.id, instructor: userId }),
      )

      const command = new AddCohortInstructorCommand(cohort.id, userId)
      const effect = await handler.execute(command)
      const exit = await Effect.runPromiseExit(effect)

      expect(Exit.isFailure(exit)).toBe(true)
      expect(cohortRepository.save).not.toHaveBeenCalled()
    })

    it("should fail when cohort is already finished", async () => {
      const cohort = await createMockCohort({ status: "finished" })
      const userId = new Types.ObjectId().toString()
      cohortRepository.findById.mockReturnValue(Effect.succeed(cohort))
      cohortInstructorRepository.findByCohortAndInstructor.mockReturnValue(
        Effect.succeed(null),
      )

      const command = new AddCohortInstructorCommand(cohort.id, userId)
      const effect = await handler.execute(command)

      await expect(Effect.runPromise(effect)).rejects.toThrow()
    })
  })
})
