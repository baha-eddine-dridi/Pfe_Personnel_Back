import { HttpException, HttpStatus } from "@nestjs/common"
import { Types } from "mongoose"

import { GetJoinedCohortInstructorHandler } from "./get-joined-cohort-instructor.handler"
import { GetJoinedCohortInstructorQuery } from "./get-joined-cohort-instructor.query"

describe("GetJoinedCohortInstructorHandler", () => {
  let handler: GetJoinedCohortInstructorHandler
  let enrollmentModel: any
  let cohortInstructorModel: any

  beforeEach(() => {
    enrollmentModel = {
      findOne: jest.fn(),
    }
    cohortInstructorModel = {
      findOne: jest.fn().mockReturnValue({
        populate: jest.fn().mockReturnValue({
          lean: jest.fn().mockReturnValue({
            exec: jest.fn().mockResolvedValue(null),
          }),
        }),
      }),
    }

    handler = new GetJoinedCohortInstructorHandler(
      enrollmentModel,
      cohortInstructorModel,
    )
  })

  describe("happy path", () => {
    it("should return instructor detail when student is enrolled and instructor exists", async () => {
      const studentId = new Types.ObjectId().toString()
      const cohortId = new Types.ObjectId().toString()
      const instructorUserId = new Types.ObjectId().toString()
      const instructorData = {
        assignedAt: new Date(),
        instructor: {
          _id: instructorUserId,
          email: "x@test.com",
          fullName: "Prof. X",
        },
      }

      enrollmentModel.findOne.mockResolvedValue({ _id: new Types.ObjectId() })
      cohortInstructorModel.findOne.mockReturnValue({
        populate: jest.fn().mockReturnValue({
          lean: jest.fn().mockReturnValue({
            exec: jest.fn().mockResolvedValue(instructorData),
          }),
        }),
      })

      const query = new GetJoinedCohortInstructorQuery(
        studentId,
        cohortId,
        instructorUserId,
      )
      const result = await handler.execute(query)

      expect(result).toEqual(instructorData)
    })

    it("should return null when instructor is not assigned to cohort", async () => {
      const studentId = new Types.ObjectId().toString()
      const cohortId = new Types.ObjectId().toString()
      const instructorUserId = new Types.ObjectId().toString()

      enrollmentModel.findOne.mockResolvedValue({ _id: new Types.ObjectId() })

      const query = new GetJoinedCohortInstructorQuery(
        studentId,
        cohortId,
        instructorUserId,
      )
      const result = await handler.execute(query)

      expect(result).toBeNull()
    })
  })

  describe("failure cases", () => {
    it("should throw RESOURCE_ACCESS_FORBIDDEN when student is not enrolled", async () => {
      const studentId = new Types.ObjectId().toString()
      const cohortId = new Types.ObjectId().toString()
      const instructorUserId = new Types.ObjectId().toString()

      enrollmentModel.findOne.mockResolvedValue(null)

      const query = new GetJoinedCohortInstructorQuery(
        studentId,
        cohortId,
        instructorUserId,
      )

      await expect(handler.execute(query)).rejects.toThrow(HttpException)
      await expect(handler.execute(query)).rejects.toMatchObject({
        status: HttpStatus.FORBIDDEN,
      })
    })
  })
})
