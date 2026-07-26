import { Effect } from "effect"
import { Types } from "mongoose"

import { User } from "../../../../domain/user/user"
import { UpdateSelfProfileCommand } from "./update-self-profile.command"
import { UpdateSelfProfileHandler } from "./update-self-profile.handler"

const createMockUser = async (overrides: Record<string, any> = {}) => {
  const effect = User.create({
    avatar: "https://avatar.url",
    email: "user@example.com",
    fullName: "Original Name",
    id: new Types.ObjectId().toString(),
    provider: "google",
    role: "student",
    ...overrides,
  })
  return Effect.runPromise(effect)
}

describe("UpdateSelfProfileHandler", () => {
  let handler: UpdateSelfProfileHandler
  let userRepository: any

  beforeEach(() => {
    userRepository = {
      getById: jest.fn(),
      save: jest.fn(),
    }

    handler = new UpdateSelfProfileHandler(userRepository)
  })

  it("should update fullName and return profile with avatarUrl mapping", async () => {
    const user = await createMockUser()
    userRepository.getById.mockReturnValue(Effect.succeed(user))
    userRepository.save.mockReturnValue(Effect.succeed(undefined))

    const primitives = user.toPrimitives()
    const command = new UpdateSelfProfileCommand(primitives.id, "New Name")
    const effect = await handler.execute(command)
    const result = await Effect.runPromise(effect)

    expect(result.fullName).toBe("New Name")
    expect(result.avatarUrl).toBe("https://avatar.url")
    expect(result.id).toBe(primitives.id)
    expect(userRepository.save).toHaveBeenCalled()
  })

  it("should update avatarUrl and return updated profile", async () => {
    const user = await createMockUser()
    userRepository.getById.mockReturnValue(Effect.succeed(user))
    userRepository.save.mockReturnValue(Effect.succeed(undefined))

    const primitives = user.toPrimitives()
    const command = new UpdateSelfProfileCommand(
      primitives.id,
      undefined,
      "https://new-avatar.url",
    )
    const effect = await handler.execute(command)
    const result = await Effect.runPromise(effect)

    expect(result.avatarUrl).toBe("https://new-avatar.url")
    expect(result.fullName).toBe("Original Name")
    expect(userRepository.save).toHaveBeenCalled()
  })

  it("should update both fullName and avatarUrl", async () => {
    const user = await createMockUser()
    userRepository.getById.mockReturnValue(Effect.succeed(user))
    userRepository.save.mockReturnValue(Effect.succeed(undefined))

    const primitives = user.toPrimitives()
    const command = new UpdateSelfProfileCommand(
      primitives.id,
      "Updated Name",
      "https://updated-avatar.url",
    )
    const effect = await handler.execute(command)
    const result = await Effect.runPromise(effect)

    expect(result.fullName).toBe("Updated Name")
    expect(result.avatarUrl).toBe("https://updated-avatar.url")
  })

  it("should keep existing values when fields are not provided", async () => {
    const user = await createMockUser({
      avatar: "https://keep-this.url",
      fullName: "Keep Me",
    })
    userRepository.getById.mockReturnValue(Effect.succeed(user))
    userRepository.save.mockReturnValue(Effect.succeed(undefined))

    const primitives = user.toPrimitives()
    const command = new UpdateSelfProfileCommand(primitives.id)
    const effect = await handler.execute(command)
    const result = await Effect.runPromise(effect)

    expect(result.fullName).toBe("Keep Me")
    expect(result.avatarUrl).toBe("https://keep-this.url")
  })

  it("should not allow status change through self-profile update", async () => {
    const user = await createMockUser()
    userRepository.getById.mockReturnValue(Effect.succeed(user))
    userRepository.save.mockReturnValue(Effect.succeed(undefined))

    const primitives = user.toPrimitives()
    const command = new UpdateSelfProfileCommand(primitives.id, "New Name")
    const effect = await handler.execute(command)
    const result = await Effect.runPromise(effect)

    expect(result.status).toBe("active")
  })

  it("should fail with NOT_FOUND when user does not exist", async () => {
    userRepository.getById.mockReturnValue(Effect.succeed(null))

    const command = new UpdateSelfProfileCommand("nonexistent-id", "New Name")
    const effect = await handler.execute(command)
    const exit = await Effect.runPromiseExit(effect)

    expect(exit._tag).toBe("Failure")
    expect(userRepository.save).not.toHaveBeenCalled()
  })

  it("should return response matching UserSummary DTO shape", async () => {
    const user = await createMockUser()
    userRepository.getById.mockReturnValue(Effect.succeed(user))
    userRepository.save.mockReturnValue(Effect.succeed(undefined))

    const primitives = user.toPrimitives()
    const command = new UpdateSelfProfileCommand(
      primitives.id,
      "Jane Doe",
      "https://new.avatar",
    )
    const effect = await handler.execute(command)
    const result = await Effect.runPromise(effect)

    expect(result).toHaveProperty("id")
    expect(result).toHaveProperty("fullName")
    expect(result).toHaveProperty("email")
    expect(result).toHaveProperty("role")
    expect(result).toHaveProperty("status")
    expect(result).toHaveProperty("avatarUrl")
    expect(result).not.toHaveProperty("avatar")
    expect(result).not.toHaveProperty("provider")
    expect(result).not.toHaveProperty("createdAt")
  })
})
