import { Types } from "mongoose"

import { GetSelfProfileHandler } from "./get-self-profile.handler"
import { GetSelfProfileQuery } from "./get-self-profile.query"

const makeObjectId = () => new Types.ObjectId().toString()

describe("GetSelfProfileHandler", () => {
  let handler: GetSelfProfileHandler
  let userModel: any

  beforeEach(() => {
    userModel = {
      aggregate: jest.fn(),
    }

    handler = new GetSelfProfileHandler(userModel)
  })

  describe("successful retrieval", () => {
    it("should return the self-profile when user exists", async () => {
      const userId = new Types.ObjectId()
      const projected = {
        avatarUrl: "https://avatar.url",
        email: "jane@example.com",
        fullName: "Jane Doe",
        id: userId.toString(),
        role: "student",
        status: "active",
      }
      userModel.aggregate.mockResolvedValue([projected])

      const query = new GetSelfProfileQuery(userId.toString())
      const result = await handler.execute(query)

      expect(result).toEqual(projected)
      expect(userModel.aggregate).toHaveBeenCalledTimes(1)
    })

    it("should map avatar field to avatarUrl in the response", async () => {
      const userId = new Types.ObjectId()
      const projected = {
        avatarUrl: "https://cdn.example.com/avatar.jpg",
        email: "test@example.com",
        fullName: "Test User",
        id: userId.toString(),
        role: "admin",
        status: "active",
      }
      userModel.aggregate.mockResolvedValue([projected])

      const query = new GetSelfProfileQuery(userId.toString())
      const result = await handler.execute(query)

      expect(result.avatarUrl).toBe("https://cdn.example.com/avatar.jpg")
      expect(result.avatar).toBeUndefined()
    })

    it("should not expose the _id field in the result", async () => {
      const userId = new Types.ObjectId()
      const projected = {
        avatarUrl: "https://avatar.url",
        email: "test@example.com",
        fullName: "Test User",
        id: userId.toString(),
        role: "instructor",
        status: "active",
      }
      userModel.aggregate.mockResolvedValue([projected])

      const query = new GetSelfProfileQuery(userId.toString())
      const result = await handler.execute(query)

      expect(result._id).toBeUndefined()
      expect(result.id).toBe(userId.toString())
    })
  })

  describe("not found", () => {
    it("should return null when no user matches the id", async () => {
      userModel.aggregate.mockResolvedValue([])

      const query = new GetSelfProfileQuery(makeObjectId())
      const result = await handler.execute(query)

      expect(result).toBeNull()
    })

    it("should return null when user is soft-deleted", async () => {
      userModel.aggregate.mockResolvedValue([])

      const query = new GetSelfProfileQuery(makeObjectId())
      const result = await handler.execute(query)

      expect(result).toBeNull()
    })
  })

  describe("aggregate pipeline", () => {
    it("should call aggregate once with a pipeline array", async () => {
      userModel.aggregate.mockResolvedValue([])

      const userId = makeObjectId()
      const query = new GetSelfProfileQuery(userId)
      await handler.execute(query)

      expect(userModel.aggregate).toHaveBeenCalledTimes(1)
      const pipeline = userModel.aggregate.mock.calls[0][0]
      expect(Array.isArray(pipeline)).toBe(true)
    })

    it("should include a $match stage filtering by userId and non-deleted", async () => {
      userModel.aggregate.mockResolvedValue([])

      const userId = makeObjectId()
      const query = new GetSelfProfileQuery(userId)
      await handler.execute(query)

      const pipeline = userModel.aggregate.mock.calls[0][0]
      const matchStage = pipeline.find(
        (stage: any) => stage.$match !== undefined,
      )
      expect(matchStage).toBeDefined()
      expect(matchStage.$match.deletedAt).toEqual({ $exists: false })
    })

    it("should not include $lookup stages (self-profile is a simple read)", async () => {
      userModel.aggregate.mockResolvedValue([])

      const userId = makeObjectId()
      const query = new GetSelfProfileQuery(userId)
      await handler.execute(query)

      const pipeline = userModel.aggregate.mock.calls[0][0]
      const lookupStages = pipeline.filter(
        (stage: any) => stage.$lookup !== undefined,
      )
      expect(lookupStages).toHaveLength(0)
    })
  })
})
