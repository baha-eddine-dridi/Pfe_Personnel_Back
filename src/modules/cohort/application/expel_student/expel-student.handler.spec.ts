import { Effect, Exit } from "effect"
import { Types } from "mongoose"

import { Cohort } from "../../../../domain/cohort/cohort"
import { StudentRemovedFromCohortEvent } from "../../../../domain/cohort/events/cohort.events"
import { Enrollment } from "../../../../domain/enrollment/enrollment"
import { ExpelStudentCommand } from "./expel-student.command"
import { ExpelStudentHandler } from "./expel-student.handler"

const createMockCohort = async (overrides: Record<string, any> = {}) => {
  return Effect.runPromise(
    Cohort.create({
      courseId: new Types.ObjectId().toString(),
      id: new Types.ObjectId().toString(),
      name: "Cohort March 2026",
      startDate: new Date("2026-03-01"),
      status: "ongoing",
      studentsCount: 1,
      ...overrides,
    }),
  )
}

const createMockEnrollment = async (cohortId: string, studentId: string) => {
  return Effect.runPromise(
    Enrollment.create({
      cohortId,
      id: new Types.ObjectId().toString(),
      studentId,
      subscriptionId: new Types.ObjectId().toString(),
    }),
  )
}

describe("ExpelStudentHandler", () => {
  let handler: ExpelStudentHandler
  let cohortRepository: any
  let enrollmentRepository: any

  beforeEach(() => {
    cohortRepository = {
      findById: jest.fn(),
      save: jest.fn().mockReturnValue(Effect.succeed(undefined)),
    }

    enrollmentRepository = {
      findByIdAndCohort: jest.fn(),
      softDelete: jest.fn().mockReturnValue(Effect.succeed(undefined)),
    }

    handler = new ExpelStudentHandler(
      cohortRepository,
      enrollmentRepository,
      {
        updateMany: jest.fn().mockReturnValue({
          exec: () => Promise.resolve({ modifiedCount: 1 }),
        }),
      } as any,
      {
        updateMany: jest.fn().mockReturnValue({
          exec: () => Promise.resolve({ modifiedCount: 1 }),
        }),
      } as any,
    )
  })

  describe("happy path", () => {
    it("should expel student from cohort", async () => {
      const cohort = await createMockCohort()
      const studentId = new Types.ObjectId().toString()
      const enrollment = await createMockEnrollment(cohort.id, studentId)
      cohortRepository.findById.mockReturnValue(Effect.succeed(cohort))
      enrollmentRepository.findByIdAndCohort.mockReturnValue(
        Effect.succeed(enrollment),
      )

      const command = new ExpelStudentCommand(cohort.id, enrollment.id)
      const effect = await handler.execute(command)
      const result = await Effect.runPromise(effect)

      expect(result.cohortId).toBe(cohort.id)
      expect(result.enrollmentId).toBe(enrollment.id)
    })

    it("should soft-delete enrollment and decrement studentsCount", async () => {
      const cohort = await createMockCohort()
      const studentId = new Types.ObjectId().toString()
      const enrollment = await createMockEnrollment(cohort.id, studentId)
      cohortRepository.findById.mockReturnValue(Effect.succeed(cohort))
      enrollmentRepository.findByIdAndCohort.mockReturnValue(
        Effect.succeed(enrollment),
      )

      const command = new ExpelStudentCommand(cohort.id, enrollment.id)
      const effect = await handler.execute(command)
      await Effect.runPromise(effect)

      expect(enrollmentRepository.softDelete).toHaveBeenCalledWith(
        enrollment.id,
      )
      const savedCohort = cohortRepository.save.mock.calls[0][0]
      expect(savedCohort.toPrimitives().studentsCount).toBe(0)
    })
  })

  describe("domain events", () => {
    it("should emit StudentRemovedFromCohortEvent via aggregate", async () => {
      const cohort = await createMockCohort()
      const studentId = new Types.ObjectId().toString()
      const enrollment = await createMockEnrollment(cohort.id, studentId)
      cohortRepository.findById.mockReturnValue(Effect.succeed(cohort))
      enrollmentRepository.findByIdAndCohort.mockReturnValue(
        Effect.succeed(enrollment),
      )

      const command = new ExpelStudentCommand(cohort.id, enrollment.id)
      const effect = await handler.execute(command)
      await Effect.runPromise(effect)

      const savedCohort = cohortRepository.save.mock.calls[0][0]
      const events = savedCohort.domainEvents
      expect(events).toHaveLength(1)
      expect(events[0]).toBeInstanceOf(StudentRemovedFromCohortEvent)
      expect(events[0].studentId).toBe(studentId)
    })
  })

  describe("failure cases", () => {
    it("should fail when cohort does not exist", async () => {
      cohortRepository.findById.mockReturnValue(Effect.succeed(null))

      const command = new ExpelStudentCommand("nonexistent", "enrollment-id")
      const effect = await handler.execute(command)
      const exit = await Effect.runPromiseExit(effect)

      expect(Exit.isFailure(exit)).toBe(true)
    })

    it("should fail when enrollment does not exist in cohort", async () => {
      const cohort = await createMockCohort()
      cohortRepository.findById.mockReturnValue(Effect.succeed(cohort))
      enrollmentRepository.findByIdAndCohort.mockReturnValue(
        Effect.succeed(null),
      )

      const command = new ExpelStudentCommand(
        cohort.id,
        "nonexistent-enrollment",
      )
      const effect = await handler.execute(command)
      const exit = await Effect.runPromiseExit(effect)

      expect(Exit.isFailure(exit)).toBe(true)
      expect(enrollmentRepository.softDelete).not.toHaveBeenCalled()
    })
  })
})
