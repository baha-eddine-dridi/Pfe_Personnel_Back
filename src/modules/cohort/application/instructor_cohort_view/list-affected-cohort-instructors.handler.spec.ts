import { HttpException, HttpStatus } from "@nestjs/common"
import { Types } from "mongoose"

import { ListAffectedCohortInstructorsHandler } from "./list-affected-cohort-instructors.handler"
import { ListAffectedCohortInstructorsQuery } from "./list-affected-cohort-instructors.query"

describe("ListAffectedCohortInstructorsHandler", () => {
  let handler: ListAffectedCohortInstructorsHandler
  let cohortInstructorModel: any

  beforeEach(() => {
    cohortInstructorModel = {
      find: jest.fn().mockReturnValue({
        populate: jest.fn().mockReturnValue({
          lean: jest.fn().mockReturnValue({
            exec: jest.fn().mockResolvedValue([]),
          }),
        }),
      }),
      findOne: jest.fn(),
    }

    handler = new ListAffectedCohortInstructorsHandler(cohortInstructorModel)
  })

  describe("happy path", () => {
    it("should return co-instructors when instructor is assigned", async () => {
      const instructorId = new Types.ObjectId().toString()
      const cohortId = new Types.ObjectId().toString()
      const instrId1 = new Types.ObjectId()
      const instrId2 = new Types.ObjectId()
      const assignmentId1 = new Types.ObjectId()
      const assignmentId2 = new Types.ObjectId()
      const instructors = [
        {
          _id: assignmentId1,
          assignedAt: new Date("2026-01-01T00:00:00.000Z"),
          instructor: {
            _id: instrId1,
            avatar: null,
            email: "y@test.com",
            fullName: "Prof. Y",
          },
        },
        {
          _id: assignmentId2,
          createdAt: new Date("2026-01-02T00:00:00.000Z"),
          instructor: {
            _id: instrId2,
            avatar: "pic.jpg",
            email: "z@test.com",
            fullName: "Prof. Z",
          },
        },
      ]

      cohortInstructorModel.findOne.mockResolvedValue({
        _id: new Types.ObjectId(),
      })
      cohortInstructorModel.find.mockReturnValue({
        populate: jest.fn().mockReturnValue({
          lean: jest.fn().mockReturnValue({
            exec: jest.fn().mockResolvedValue(instructors),
          }),
        }),
      })

      const query = new ListAffectedCohortInstructorsQuery(
        instructorId,
        cohortId,
      )
      const result = await handler.execute(query)

      expect(result).toEqual([
        {
          _id: String(assignmentId1),
          assignedAt: new Date("2026-01-01T00:00:00.000Z"),
          instructor: {
            _id: String(instrId1),
            avatar: null,
            email: "y@test.com",
            fullName: "Prof. Y",
          },
        },
        {
          _id: String(assignmentId2),
          assignedAt: new Date("2026-01-02T00:00:00.000Z"),
          instructor: {
            _id: String(instrId2),
            avatar: "pic.jpg",
            email: "z@test.com",
            fullName: "Prof. Z",
          },
        },
      ])
    })

    it("should return empty array when no other instructors assigned", async () => {
      const instructorId = new Types.ObjectId().toString()
      const cohortId = new Types.ObjectId().toString()

      cohortInstructorModel.findOne.mockResolvedValue({
        _id: new Types.ObjectId(),
      })

      const query = new ListAffectedCohortInstructorsQuery(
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

      const query = new ListAffectedCohortInstructorsQuery(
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
