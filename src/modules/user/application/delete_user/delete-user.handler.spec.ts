import { Effect } from "effect"
import { Types } from "mongoose"

import { User } from "../../../../domain/user/user"
import { DeleteUserCommand } from "./delete-user.command"
import { DeleteUserHandler } from "./delete-user.handler"

const createMockUser = async (overrides: Record<string, any> = {}) => {
  const effect = User.create({
    avatar: "https://avatar.url",
    email: "user@example.com",
    fullName: "Test User",
    id: new Types.ObjectId().toString(),
    provider: "google",
    role: "student",
    ...overrides,
  })
  return Effect.runPromise(effect)
}

describe("DeleteUserHandler", () => {
  let handler: DeleteUserHandler
  let userRepository: any

  beforeEach(() => {
    userRepository = {
      getById: jest.fn(),
      save: jest.fn(),
    }

    handler = new DeleteUserHandler(userRepository)
  })

  it("should soft-delete user (mark as deleted)", async () => {
    const user = await createMockUser()
    userRepository.getById.mockReturnValue(Effect.succeed(user))
    userRepository.save.mockImplementation((u: any) => {
      const primitives = u.toPrimitives()
      expect(primitives.status).toBe("suspended")
      expect(primitives.deletedAt).toBeDefined()
      return Effect.succeed(undefined)
    })

    const command = new DeleteUserCommand(user.id)
    const effect = await handler.execute(command)
    await Effect.runPromise(effect)

    expect(userRepository.save).toHaveBeenCalled()
  })

  it("should fail with NOT_FOUND when user does not exist", async () => {
    userRepository.getById.mockReturnValue(Effect.succeed(null))

    const command = new DeleteUserCommand("nonexistent-id")
    const effect = await handler.execute(command)
    const exit = await Effect.runPromiseExit(effect)

    expect(exit._tag).toBe("Failure")
    expect(userRepository.save).not.toHaveBeenCalled()
  })
})
