import { HttpException, HttpStatus } from "@nestjs/common"
import { Types } from "mongoose"

import { ListJoinedCohortsHandler } from "./list-joined-cohorts.handler"
import { ListJoinedCohortsQuery } from "./list-joined-cohorts.query"

describe("ListJoinedCohortsHandler", () => {
  let handler: ListJoinedCohortsHandler
  let enrollmentModel: any

  beforeEach(() => {
    enrollmentModel = {
      aggregate: jest.fn(),
    }

    handler = new ListJoinedCohortsHandler(enrollmentModel)
  })

  describe("happy path", () => {
    it("should return joined cohorts for the student", async () => {
      const studentId = new Types.ObjectId().toString()
      const expected = [
        {
          cohortId: new Types.ObjectId().toString(),
          endDate: null,
          enrolledAt: new Date("2026-01-15"),
          enrollmentCount: 5,
          name: "Cohort A",
          startDate: new Date("2026-01-01"),
          status: "ongoing",
        },
      ]
      enrollmentModel.aggregate.mockResolvedValue(expected)

      const query = new ListJoinedCohortsQuery(studentId)
      const result = await handler.execute(query)

      expect(result).toEqual(expected)
      expect(enrollmentModel.aggregate).toHaveBeenCalledTimes(1)
    })

    it("should return empty array when student has no enrollments", async () => {
      const studentId = new Types.ObjectId().toString()
      enrollmentModel.aggregate.mockResolvedValue([])

      const query = new ListJoinedCohortsQuery(studentId)
      const result = await handler.execute(query)

      expect(result).toEqual([])
    })
  })
})
