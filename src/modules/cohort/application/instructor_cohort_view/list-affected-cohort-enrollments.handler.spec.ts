import { HttpException, HttpStatus } from "@nestjs/common"
import { Types } from "mongoose"

import { ListAffectedCohortEnrollmentsHandler } from "./list-affected-cohort-enrollments.handler"
import { ListAffectedCohortEnrollmentsQuery } from "./list-affected-cohort-enrollments.query"

describe("ListAffectedCohortEnrollmentsHandler", () => {
  let handler: ListAffectedCohortEnrollmentsHandler
  let cohortInstructorModel: any
  let enrollmentModel: any

  beforeEach(() => {
    cohortInstructorModel = {
      findOne: jest.fn(),
    }
    enrollmentModel = {
      aggregate: jest.fn(),
    }

    handler = new ListAffectedCohortEnrollmentsHandler(
      cohortInstructorModel,
      enrollmentModel,
    )
  })

  describe("happy path", () => {
    it("should return cohort enrollments when instructor is assigned", async () => {
      const instructorId = new Types.ObjectId().toString()
      const cohortId = new Types.ObjectId().toString()

      cohortInstructorModel.findOne.mockResolvedValue({
        _id: new Types.ObjectId(),
      })
      const enrollments = [
        {
          completedLessonsCount: 3,
          enrolledAt: new Date(),
          enrollmentId: new Types.ObjectId().toString(),
          score: 75,
          student: { email: "bob@test.com", fullName: "Bob" },
        },
      ]
      enrollmentModel.aggregate.mockResolvedValue(enrollments)

      const query = new ListAffectedCohortEnrollmentsQuery(
        instructorId,
        cohortId,
      )
      const result = await handler.execute(query)

      expect(result).toEqual(enrollments)
    })

    it("should return empty array when cohort has no enrollments", async () => {
      const instructorId = new Types.ObjectId().toString()
      const cohortId = new Types.ObjectId().toString()

      cohortInstructorModel.findOne.mockResolvedValue({
        _id: new Types.ObjectId(),
      })
      enrollmentModel.aggregate.mockResolvedValue([])

      const query = new ListAffectedCohortEnrollmentsQuery(
        instructorId,
        cohortId,
      )
      const result = await handler.execute(query)

      expect(result).toEqual([])
    })
  })

  describe("failure cases", () => {
    it("should throw RESOURCE_ACCESS_FORBIDDEN when instructor is not assigned to cohort", async () => {
      const instructorId = new Types.ObjectId().toString()
      const cohortId = new Types.ObjectId().toString()

      cohortInstructorModel.findOne.mockResolvedValue(null)

      const query = new ListAffectedCohortEnrollmentsQuery(
        instructorId,
        cohortId,
      )

      await expect(handler.execute(query)).rejects.toThrow(HttpException)
      await expect(handler.execute(query)).rejects.toMatchObject({
        status: HttpStatus.FORBIDDEN,
      })
    })
  })
})
