import { HttpException, HttpStatus } from "@nestjs/common"
import { Types } from "mongoose"

import { ListJoinedCohortInstructorsHandler } from "./list-joined-cohort-instructors.handler"
import { ListJoinedCohortInstructorsQuery } from "./list-joined-cohort-instructors.query"

describe("ListJoinedCohortInstructorsHandler", () => {
  let handler: ListJoinedCohortInstructorsHandler
  let enrollmentModel: any
  let cohortInstructorModel: any

  beforeEach(() => {
    enrollmentModel = {
      findOne: jest.fn(),
    }
    cohortInstructorModel = {
      find: jest.fn().mockReturnValue({
        populate: jest.fn().mockReturnValue({
          lean: jest.fn().mockReturnValue({
            exec: jest.fn().mockResolvedValue([]),
          }),
        }),
      }),
    }

    handler = new ListJoinedCohortInstructorsHandler(
      enrollmentModel,
      cohortInstructorModel,
    )
  })

  describe("happy path", () => {
    it("should return instructors when student is enrolled", async () => {
      const studentId = new Types.ObjectId().toString()
      const cohortId = new Types.ObjectId().toString()
      const instructorId = new Types.ObjectId()
      const assignmentId = new Types.ObjectId()
      const instructors = [
        {
          _id: assignmentId,
          assignedAt: new Date("2026-01-01T00:00:00.000Z"),
          instructor: {
            _id: instructorId,
            avatar: null,
            email: "smith@test.com",
            fullName: "Prof. Smith",
          },
        },
      ]

      enrollmentModel.findOne.mockResolvedValue({ _id: new Types.ObjectId() })
      cohortInstructorModel.find.mockReturnValue({
        populate: jest.fn().mockReturnValue({
          lean: jest.fn().mockReturnValue({
            exec: jest.fn().mockResolvedValue(instructors),
          }),
        }),
      })

      const query = new ListJoinedCohortInstructorsQuery(studentId, cohortId)
      const result = await handler.execute(query)

      expect(result).toEqual([
        {
          _id: String(assignmentId),
          assignedAt: new Date("2026-01-01T00:00:00.000Z"),
          instructor: {
            _id: String(instructorId),
            avatar: null,
            email: "smith@test.com",
            fullName: "Prof. Smith",
          },
        },
      ])
    })

    it("should return empty array when no instructors assigned", async () => {
      const studentId = new Types.ObjectId().toString()
      const cohortId = new Types.ObjectId().toString()

      enrollmentModel.findOne.mockResolvedValue({ _id: new Types.ObjectId() })

      const query = new ListJoinedCohortInstructorsQuery(studentId, cohortId)
      const result = await handler.execute(query)

      expect(result).toEqual([])
    })
  })

  describe("failure cases", () => {
    it("should throw RESOURCE_ACCESS_FORBIDDEN when student is not enrolled", async () => {
      const studentId = new Types.ObjectId().toString()
      const cohortId = new Types.ObjectId().toString()

      enrollmentModel.findOne.mockResolvedValue(null)

      const query = new ListJoinedCohortInstructorsQuery(studentId, cohortId)

      await expect(handler.execute(query)).rejects.toThrow(HttpException)
      await expect(handler.execute(query)).rejects.toMatchObject({
        status: HttpStatus.FORBIDDEN,
      })
    })
  })
})
