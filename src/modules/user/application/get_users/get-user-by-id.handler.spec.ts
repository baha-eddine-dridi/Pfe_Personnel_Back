import { Types } from "mongoose"

import { GetUserByIdHandler } from "./get-user-by-id.handler"
import { GetUserByIdQuery } from "./get-user-by-id.query"

const makeObjectId = () => new Types.ObjectId().toString()

const buildMockUserDoc = (overrides: Record<string, any> = {}) => ({
  _id: new Types.ObjectId(),
  avatar: "https://avatar.url",
  createdAt: new Date("2024-01-01"),
  email: "user@example.com",
  enrollments: [],
  fullName: "Test User",
  provider: "google",
  role: "student",
  status: "active",
  subscriptions: [],
  updatedAt: new Date("2024-01-02"),
  ...overrides,
})

describe("GetUserByIdHandler", () => {
  let handler: GetUserByIdHandler
  let userModel: any

  beforeEach(() => {
    userModel = {
      aggregate: jest.fn(),
    }

    handler = new GetUserByIdHandler(userModel)
  })

  describe("successful retrieval", () => {
    it("should return the projected user when found", async () => {
      const doc = buildMockUserDoc()
      const projected = {
        avatar: doc.avatar,
        createdAt: doc.createdAt,
        email: doc.email,
        enrollments: [],
        fullName: doc.fullName,
        provider: doc.provider,
        role: doc.role,
        status: doc.status,
        subscriptions: [],
        updatedAt: doc.updatedAt,
        userId: doc._id.toString(),
      }
      userModel.aggregate.mockResolvedValue([projected])

      const query = new GetUserByIdQuery(doc._id.toString())
      const result = await handler.execute(query)

      expect(result).toEqual(projected)
      expect(userModel.aggregate).toHaveBeenCalledTimes(1)
    })

    it("should include subscriptions joined from the user doc", async () => {
      const userId = new Types.ObjectId()
      const subscriptions = [
        {
          _id: new Types.ObjectId(),
          course: new Types.ObjectId(),
          createdAt: new Date(),
          subscriptionType: "bank_transfer",
        },
      ]
      const projected = {
        avatar: "https://avatar.url",
        createdAt: new Date(),
        email: "student@example.com",
        enrollments: [],
        fullName: "Student One",
        provider: "google",
        role: "student",
        status: "active",
        subscriptions,
        updatedAt: new Date(),
        userId: userId.toString(),
      }
      userModel.aggregate.mockResolvedValue([projected])

      const query = new GetUserByIdQuery(userId.toString())
      const result = await handler.execute(query)

      expect(result.subscriptions).toHaveLength(1)
      expect(result.subscriptions[0].subscriptionType).toBe("bank_transfer")
    })

    it("should include enrollments joined from the user doc", async () => {
      const userId = new Types.ObjectId()
      const enrollments = [
        {
          _id: new Types.ObjectId(),
          cohort: new Types.ObjectId(),
          enrolledAt: new Date(),
          score: 85,
        },
      ]
      const projected = {
        avatar: "https://avatar.url",
        createdAt: new Date(),
        email: "student2@example.com",
        enrollments,
        fullName: "Student Two",
        provider: "google",
        role: "student",
        status: "active",
        subscriptions: [],
        updatedAt: new Date(),
        userId: userId.toString(),
      }
      userModel.aggregate.mockResolvedValue([projected])

      const query = new GetUserByIdQuery(userId.toString())
      const result = await handler.execute(query)

      expect(result.enrollments).toHaveLength(1)
      expect(result.enrollments[0].score).toBe(85)
    })

    it("should not expose the _id field in the result", async () => {
      const userId = new Types.ObjectId()
      const projected = {
        avatar: "https://avatar.url",
        createdAt: new Date(),
        email: "test@example.com",
        enrollments: [],
        fullName: "Test User",
        provider: "google",
        role: "admin",
        status: "active",
        subscriptions: [],
        updatedAt: new Date(),
        userId: userId.toString(),
      }
      userModel.aggregate.mockResolvedValue([projected])

      const query = new GetUserByIdQuery(userId.toString())
      const result = await handler.execute(query)

      expect(result._id).toBeUndefined()
      expect(result.userId).toBe(userId.toString())
    })
  })

  describe("not found", () => {
    it("should return null when no user matches the id", async () => {
      userModel.aggregate.mockResolvedValue([])

      const query = new GetUserByIdQuery(makeObjectId())
      const result = await handler.execute(query)

      expect(result).toBeNull()
    })

    it("should return null when user is soft-deleted (aggregate returns empty)", async () => {
      userModel.aggregate.mockResolvedValue([])

      const query = new GetUserByIdQuery(makeObjectId())
      const result = await handler.execute(query)

      expect(result).toBeNull()
    })
  })

  describe("aggregate pipeline", () => {
    it("should call aggregate once with a pipeline array", async () => {
      userModel.aggregate.mockResolvedValue([])

      const userId = makeObjectId()
      const query = new GetUserByIdQuery(userId)
      await handler.execute(query)

      expect(userModel.aggregate).toHaveBeenCalledTimes(1)
      const pipeline = userModel.aggregate.mock.calls[0][0]
      expect(Array.isArray(pipeline)).toBe(true)
    })

    it("should include a $match stage in the pipeline", async () => {
      userModel.aggregate.mockResolvedValue([])

      const userId = makeObjectId()
      const query = new GetUserByIdQuery(userId)
      await handler.execute(query)

      const pipeline = userModel.aggregate.mock.calls[0][0]
      const matchStage = pipeline.find(
        (stage: any) => stage.$match !== undefined,
      )
      expect(matchStage).toBeDefined()
      expect(matchStage.$match.deletedAt).toEqual({ $exists: false })
    })

    it("should include $lookup stages for subscriptions and enrollments", async () => {
      userModel.aggregate.mockResolvedValue([])

      const userId = makeObjectId()
      const query = new GetUserByIdQuery(userId)
      await handler.execute(query)

      const pipeline = userModel.aggregate.mock.calls[0][0]
      const lookupStages = pipeline.filter(
        (stage: any) => stage.$lookup !== undefined,
      )
      const fromValues = lookupStages.map((s: any) => s.$lookup.from)

      expect(fromValues).toContain("subscriptions")
      expect(fromValues).toContain("enrollments")
    })
  })
})
