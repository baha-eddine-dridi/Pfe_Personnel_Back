import { Effect } from "effect"
import { Types } from "mongoose"

import { User } from "../../../../domain/user/user"
import { UpdateUserCommand } from "./update-user.command"
import { UpdateUserHandler } from "./update-user.handler"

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

describe("UpdateUserHandler", () => {
  let handler: UpdateUserHandler
  let userRepository: any

  beforeEach(() => {
    userRepository = {
      getById: jest.fn(),
      save: jest.fn(),
    }

    handler = new UpdateUserHandler(userRepository)
  })

  it("should update fullName and return updated primitives", async () => {
    const user = await createMockUser()
    userRepository.getById.mockReturnValue(Effect.succeed(user))
    userRepository.save.mockReturnValue(Effect.succeed(undefined))

    const command = new UpdateUserCommand(user.id, "New Name")
    const effect = await handler.execute(command)
    const result = await Effect.runPromise(effect)

    expect(result.fullName).toBe("New Name")
    expect(userRepository.save).toHaveBeenCalled()
  })

  it("should update status to suspended", async () => {
    const user = await createMockUser()
    userRepository.getById.mockReturnValue(Effect.succeed(user))
    userRepository.save.mockReturnValue(Effect.succeed(undefined))

    const command = new UpdateUserCommand(user.id, undefined, "suspended")
    const effect = await handler.execute(command)
    const result = await Effect.runPromise(effect)

    expect(result.status).toBe("suspended")
    expect(userRepository.save).toHaveBeenCalled()
  })

  it("should keep existing values when fields are not provided", async () => {
    const user = await createMockUser({ fullName: "Keep Me" })
    userRepository.getById.mockReturnValue(Effect.succeed(user))
    userRepository.save.mockReturnValue(Effect.succeed(undefined))

    const command = new UpdateUserCommand(user.id)
    const effect = await handler.execute(command)
    const result = await Effect.runPromise(effect)

    expect(result.fullName).toBe("Keep Me")
    expect(result.status).toBe("active")
  })

  it("should fail with NOT_FOUND when user does not exist", async () => {
    userRepository.getById.mockReturnValue(Effect.succeed(null))

    const command = new UpdateUserCommand("nonexistent-id", "New Name")
    const effect = await handler.execute(command)
    const exit = await Effect.runPromiseExit(effect)

    expect(exit._tag).toBe("Failure")
    expect(userRepository.save).not.toHaveBeenCalled()
  })
})
