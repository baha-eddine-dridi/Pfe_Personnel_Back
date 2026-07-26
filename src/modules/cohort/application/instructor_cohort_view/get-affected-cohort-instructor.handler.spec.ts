import { HttpException, HttpStatus } from "@nestjs/common"
import { Types } from "mongoose"

import { GetAffectedCohortInstructorHandler } from "./get-affected-cohort-instructor.handler"
import { GetAffectedCohortInstructorQuery } from "./get-affected-cohort-instructor.query"

describe("GetAffectedCohortInstructorHandler", () => {
  let handler: GetAffectedCohortInstructorHandler
  let cohortInstructorModel: any

  beforeEach(() => {
    cohortInstructorModel = {
      findOne: jest.fn().mockReturnValue({
        populate: jest.fn().mockReturnValue({
          lean: jest.fn().mockReturnValue({
            exec: jest.fn().mockResolvedValue(null),
          }),
        }),
      }),
    }

    handler = new GetAffectedCohortInstructorHandler(cohortInstructorModel)
  })

  describe("happy path", () => {
    it("should return instructor detail when requester is assigned to cohort", async () => {
      const instructorId = new Types.ObjectId().toString()
      const cohortId = new Types.ObjectId().toString()
      const targetUserId = new Types.ObjectId().toString()
      const instructorData = {
        assignedAt: new Date(),
        instructor: {
          _id: targetUserId,
          email: "a@test.com",
          fullName: "Prof. A",
        },
      }

      // First call: verify assignment
      cohortInstructorModel.findOne
        .mockResolvedValueOnce({ _id: new Types.ObjectId() })
        // Second call: find target instructor
        .mockReturnValueOnce({
          populate: jest.fn().mockReturnValue({
            lean: jest.fn().mockReturnValue({
              exec: jest.fn().mockResolvedValue(instructorData),
            }),
          }),
        })

      const query = new GetAffectedCohortInstructorQuery(
        instructorId,
        cohortId,
        targetUserId,
      )
      const result = await handler.execute(query)

      expect(result).toEqual(instructorData)
    })

    it("should return null when target instructor is not assigned", async () => {
      const instructorId = new Types.ObjectId().toString()
      const cohortId = new Types.ObjectId().toString()
      const targetUserId = new Types.ObjectId().toString()

      cohortInstructorModel.findOne
        .mockResolvedValueOnce({ _id: new Types.ObjectId() })
        .mockReturnValueOnce({
          populate: jest.fn().mockReturnValue({
            lean: jest.fn().mockReturnValue({
              exec: jest.fn().mockResolvedValue(null),
            }),
          }),
        })

      const query = new GetAffectedCohortInstructorQuery(
        instructorId,
        cohortId,
        targetUserId,
      )
      const result = await handler.execute(query)

      expect(result).toBeNull()
    })
  })

  describe("failure cases", () => {
    it("should throw RESOURCE_ACCESS_FORBIDDEN when requester is not assigned to cohort", async () => {
      const instructorId = new Types.ObjectId().toString()
      const cohortId = new Types.ObjectId().toString()
      const targetUserId = new Types.ObjectId().toString()

      cohortInstructorModel.findOne.mockResolvedValue(null)

      const query = new GetAffectedCohortInstructorQuery(
        instructorId,
        cohortId,
        targetUserId,
      )

      await expect(handler.execute(query)).rejects.toThrow(HttpException)
      await expect(handler.execute(query)).rejects.toMatchObject({
        status: HttpStatus.FORBIDDEN,
      })
    })
  })
})
