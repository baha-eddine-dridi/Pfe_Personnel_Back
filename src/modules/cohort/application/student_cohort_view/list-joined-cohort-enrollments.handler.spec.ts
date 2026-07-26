import { HttpException, HttpStatus } from "@nestjs/common"
import { Types } from "mongoose"

import { ListJoinedCohortEnrollmentsHandler } from "./list-joined-cohort-enrollments.handler"
import { ListJoinedCohortEnrollmentsQuery } from "./list-joined-cohort-enrollments.query"

describe("ListJoinedCohortEnrollmentsHandler", () => {
  let handler: ListJoinedCohortEnrollmentsHandler
  let enrollmentModel: any

  beforeEach(() => {
    enrollmentModel = {
      aggregate: jest.fn(),
      findOne: jest.fn(),
    }

    handler = new ListJoinedCohortEnrollmentsHandler(enrollmentModel)
  })

  describe("happy path", () => {
    it("should return classmates when student is enrolled in the cohort", async () => {
      const studentId = new Types.ObjectId().toString()
      const cohortId = new Types.ObjectId().toString()

      enrollmentModel.findOne.mockResolvedValue({ _id: new Types.ObjectId() })
      const classmates = [
        {
          enrolledAt: new Date(),
          enrollmentId: new Types.ObjectId().toString(),
          student: { email: "alice@test.com", fullName: "Alice" },
        },
      ]
      enrollmentModel.aggregate.mockResolvedValue(classmates)

      const query = new ListJoinedCohortEnrollmentsQuery(studentId, cohortId)
      const result = await handler.execute(query)

      expect(result).toEqual(classmates)
      expect(enrollmentModel.aggregate).toHaveBeenCalledTimes(1)
    })

    it("should return empty array when cohort has no other students", async () => {
      const studentId = new Types.ObjectId().toString()
      const cohortId = new Types.ObjectId().toString()

      enrollmentModel.findOne.mockResolvedValue({ _id: new Types.ObjectId() })
      enrollmentModel.aggregate.mockResolvedValue([])

      const query = new ListJoinedCohortEnrollmentsQuery(studentId, cohortId)
      const result = await handler.execute(query)

      expect(result).toEqual([])
    })
  })

  describe("failure cases", () => {
    it("should throw RESOURCE_ACCESS_FORBIDDEN when student is not enrolled", async () => {
      const studentId = new Types.ObjectId().toString()
      const cohortId = new Types.ObjectId().toString()

      enrollmentModel.findOne.mockResolvedValue(null)

      const query = new ListJoinedCohortEnrollmentsQuery(studentId, cohortId)

      await expect(handler.execute(query)).rejects.toThrow(HttpException)
      await expect(handler.execute(query)).rejects.toMatchObject({
        status: HttpStatus.FORBIDDEN,
      })
    })
  })
})
