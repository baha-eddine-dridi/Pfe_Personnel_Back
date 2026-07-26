import { Effect } from "effect"
import { Types } from "mongoose"

import { UserActivatedEvent } from "../../../../domain/user/events/user-activated.event"
import { User } from "../../../../domain/user/user"
import { ActivateUserCommand } from "./activate-user.command"
import { ActivateUserHandler } from "./activate-user.handler"

const createMockUser = async (overrides: Record<string, any> = {}) => {
  const effect = User.create({
    avatar: "https://avatar.url",
    email: "user@example.com",
    fullName: "Test User",
    id: new Types.ObjectId().toString(),
    provider: "google",
    role: "student",
    status: "active",
    ...overrides,
  })
  return Effect.runPromise(effect)
}

describe("ActivateUserHandler", () => {
  let handler: ActivateUserHandler
  let userRepository: any

  beforeEach(() => {
    userRepository = {
      getById: jest.fn(),
      save: jest.fn(),
    }

    handler = new ActivateUserHandler(userRepository)
  })

  describe("successful activation", () => {
    it("should activate a suspended user and return userId + status", async () => {
      const user = await createMockUser({ status: "suspended" })
      userRepository.getById.mockReturnValue(Effect.succeed(user))
      userRepository.save.mockReturnValue(Effect.succeed(undefined))

      const command = new ActivateUserCommand(user.id)
      const effect = await handler.execute(command)
      const result = await Effect.runPromise(effect)

      expect(result).toEqual({ status: "active", userId: user.id })
    })

    it("should persist the activated user", async () => {
      const user = await createMockUser({ status: "suspended" })
      userRepository.getById.mockReturnValue(Effect.succeed(user))
      userRepository.save.mockReturnValue(Effect.succeed(undefined))

      const command = new ActivateUserCommand(user.id)
      const effect = await handler.execute(command)
      await Effect.runPromise(effect)

      expect(userRepository.save).toHaveBeenCalledTimes(1)
      const savedUser = userRepository.save.mock.calls[0][0]
      expect(savedUser.toPrimitives().status).toBe("active")
    })

    it("should update the updatedAt timestamp on activation", async () => {
      const user = await createMockUser({ status: "suspended" })
      const originalUpdatedAt = user.toPrimitives().updatedAt
      userRepository.getById.mockReturnValue(Effect.succeed(user))
      userRepository.save.mockReturnValue(Effect.succeed(undefined))

      const command = new ActivateUserCommand(user.id)
      const effect = await handler.execute(command)
      await Effect.runPromise(effect)

      const savedUser = userRepository.save.mock.calls[0][0]
      expect(
        savedUser.toPrimitives().updatedAt.getTime(),
      ).toBeGreaterThanOrEqual(originalUpdatedAt.getTime())
    })
  })

  describe("no-op when already active", () => {
    it("should return 'active' status without emitting event when user is already active", async () => {
      const user = await createMockUser({ status: "active" })
      userRepository.getById.mockReturnValue(Effect.succeed(user))
      userRepository.save.mockReturnValue(Effect.succeed(undefined))

      const command = new ActivateUserCommand(user.id)
      const effect = await handler.execute(command)
      const result = await Effect.runPromise(effect)

      expect(result.status).toBe("active")
      const savedUser = userRepository.save.mock.calls[0][0]
      expect(savedUser.domainEvents).toHaveLength(0)
    })
  })

  describe("domain events", () => {
    it("should emit UserActivatedEvent when a suspended user is activated", async () => {
      const user = await createMockUser({ status: "suspended" })
      userRepository.getById.mockReturnValue(Effect.succeed(user))
      userRepository.save.mockReturnValue(Effect.succeed(undefined))

      const command = new ActivateUserCommand(user.id)
      const effect = await handler.execute(command)
      await Effect.runPromise(effect)

      const savedUser = userRepository.save.mock.calls[0][0]
      const events = savedUser.domainEvents
      expect(events).toHaveLength(1)
      expect(events[0]).toBeInstanceOf(UserActivatedEvent)
      expect(events[0].userId).toBe(user.id)
    })

    it("should not emit event when user is already active", async () => {
      const user = await createMockUser({ status: "active" })
      userRepository.getById.mockReturnValue(Effect.succeed(user))
      userRepository.save.mockReturnValue(Effect.succeed(undefined))

      const command = new ActivateUserCommand(user.id)
      const effect = await handler.execute(command)
      await Effect.runPromise(effect)

      const savedUser = userRepository.save.mock.calls[0][0]
      expect(savedUser.domainEvents).toHaveLength(0)
    })
  })

  describe("failure cases", () => {
    it("should fail with NOT_FOUND when user does not exist", async () => {
      userRepository.getById.mockReturnValue(Effect.succeed(null))

      const command = new ActivateUserCommand("nonexistent-id")
      const effect = await handler.execute(command)
      const exit = await Effect.runPromiseExit(effect)

      expect(exit._tag).toBe("Failure")
      expect(userRepository.save).not.toHaveBeenCalled()
    })

    it("should not persist anything when user is not found", async () => {
      userRepository.getById.mockReturnValue(Effect.succeed(null))

      const command = new ActivateUserCommand(new Types.ObjectId().toString())
      const effect = await handler.execute(command)
      const exit = await Effect.runPromiseExit(effect)

      expect(exit._tag).toBe("Failure")
      expect(userRepository.save).not.toHaveBeenCalled()
    })
  })
})
