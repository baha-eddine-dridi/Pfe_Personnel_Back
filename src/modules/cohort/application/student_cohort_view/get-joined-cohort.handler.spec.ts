import { HttpException, HttpStatus } from "@nestjs/common"
import { Types } from "mongoose"

import { GetJoinedCohortHandler } from "./get-joined-cohort.handler"
import { GetJoinedCohortQuery } from "./get-joined-cohort.query"

describe("GetJoinedCohortHandler", () => {
  let handler: GetJoinedCohortHandler
  let enrollmentModel: any
  let cohortModel: any

  beforeEach(() => {
    enrollmentModel = {
      findOne: jest.fn(),
    }
    cohortModel = {
      findOne: jest.fn(),
    }

    handler = new GetJoinedCohortHandler(enrollmentModel, cohortModel)
  })

  describe("happy path", () => {
    it("should return cohort details when student is enrolled", async () => {
      const studentId = new Types.ObjectId().toString()
      const cohortId = new Types.ObjectId()

      enrollmentModel.findOne.mockResolvedValue({ _id: new Types.ObjectId() })
      cohortModel.findOne.mockResolvedValue({
        _id: cohortId,
        createdAt: new Date("2026-02-01"),
        endDate: null,
        name: "Cohort March",
        startDate: new Date("2026-03-01"),
        status: "ongoing",
      })

      const query = new GetJoinedCohortQuery(studentId, cohortId.toString())
      const result = await handler.execute(query)

      expect(result).toMatchObject({
        cohortId: cohortId.toString(),
        name: "Cohort March",
        status: "ongoing",
      })
    })

    it("should return null when cohort is soft-deleted", async () => {
      const studentId = new Types.ObjectId().toString()
      const cohortId = new Types.ObjectId().toString()

      enrollmentModel.findOne.mockResolvedValue({ _id: new Types.ObjectId() })
      cohortModel.findOne.mockResolvedValue(null)

      const query = new GetJoinedCohortQuery(studentId, cohortId)
      const result = await handler.execute(query)

      expect(result).toBeNull()
    })
  })

  describe("failure cases", () => {
    it("should throw RESOURCE_ACCESS_FORBIDDEN when student is not enrolled in the cohort", async () => {
      const studentId = new Types.ObjectId().toString()
      const cohortId = new Types.ObjectId().toString()

      enrollmentModel.findOne.mockResolvedValue(null)

      const query = new GetJoinedCohortQuery(studentId, cohortId)

      await expect(handler.execute(query)).rejects.toThrow(HttpException)
      await expect(handler.execute(query)).rejects.toMatchObject({
        status: HttpStatus.FORBIDDEN,
      })
    })
  })
})
