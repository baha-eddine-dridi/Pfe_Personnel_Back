import { Types } from "mongoose"

import { ListAffectedCohortsHandler } from "./list-affected-cohorts.handler"
import { ListAffectedCohortsQuery } from "./list-affected-cohorts.query"

describe("ListAffectedCohortsHandler", () => {
  let handler: ListAffectedCohortsHandler
  let cohortInstructorModel: any

  beforeEach(() => {
    cohortInstructorModel = {
      aggregate: jest.fn(),
    }

    handler = new ListAffectedCohortsHandler(cohortInstructorModel)
  })

  describe("happy path", () => {
    it("should return assigned cohorts for the instructor", async () => {
      const instructorId = new Types.ObjectId().toString()
      const expected = [
        {
          assignedAt: new Date("2026-02-15"),
          cohortId: new Types.ObjectId().toString(),
          endDate: null,
          enrollmentCount: 10,
          name: "Cohort Alpha",
          startDate: new Date("2026-03-01"),
          status: "ongoing",
        },
      ]
      cohortInstructorModel.aggregate.mockResolvedValue(expected)

      const query = new ListAffectedCohortsQuery(instructorId)
      const result = await handler.execute(query)

      expect(result).toEqual(expected)
      expect(cohortInstructorModel.aggregate).toHaveBeenCalledTimes(1)
    })

    it("should return empty array when instructor has no assignments", async () => {
      const instructorId = new Types.ObjectId().toString()
      cohortInstructorModel.aggregate.mockResolvedValue([])

      const query = new ListAffectedCohortsQuery(instructorId)
      const result = await handler.execute(query)

      expect(result).toEqual([])
    })
  })
})
