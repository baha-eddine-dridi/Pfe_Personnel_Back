import { Effect } from "effect"
import { Types } from "mongoose"

import { UserSuspendedEvent } from "../../../../domain/user/events/user-suspended.event"
import { User } from "../../../../domain/user/user"
import { SuspendUserCommand } from "./suspend-user.command"
import { SuspendUserHandler } from "./suspend-user.handler"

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

describe("SuspendUserHandler", () => {
  let handler: SuspendUserHandler
  let userRepository: any

  beforeEach(() => {
    userRepository = {
      getById: jest.fn(),
      save: jest.fn(),
    }

    handler = new SuspendUserHandler(userRepository)
  })

  describe("successful suspension", () => {
    it("should suspend an active user and return userId + status", async () => {
      const user = await createMockUser({ status: "active" })
      userRepository.getById.mockReturnValue(Effect.succeed(user))
      userRepository.save.mockReturnValue(Effect.succeed(undefined))

      const command = new SuspendUserCommand(user.id)
      const effect = await handler.execute(command)
      const result = await Effect.runPromise(effect)

      expect(result).toEqual({ status: "suspended", userId: user.id })
    })

    it("should persist the suspended user", async () => {
      const user = await createMockUser({ status: "active" })
      userRepository.getById.mockReturnValue(Effect.succeed(user))
      userRepository.save.mockReturnValue(Effect.succeed(undefined))

      const command = new SuspendUserCommand(user.id)
      const effect = await handler.execute(command)
      await Effect.runPromise(effect)

      expect(userRepository.save).toHaveBeenCalledTimes(1)
      const savedUser = userRepository.save.mock.calls[0][0]
      expect(savedUser.toPrimitives().status).toBe("suspended")
    })

    it("should update the updatedAt timestamp on suspension", async () => {
      const user = await createMockUser({ status: "active" })
      const originalUpdatedAt = user.toPrimitives().updatedAt
      userRepository.getById.mockReturnValue(Effect.succeed(user))
      userRepository.save.mockReturnValue(Effect.succeed(undefined))

      const command = new SuspendUserCommand(user.id)
      const effect = await handler.execute(command)
      await Effect.runPromise(effect)

      const savedUser = userRepository.save.mock.calls[0][0]
      expect(
        savedUser.toPrimitives().updatedAt.getTime(),
      ).toBeGreaterThanOrEqual(originalUpdatedAt.getTime())
    })
  })

  describe("no-op when already suspended", () => {
    it("should return 'suspended' status without emitting event when user is already suspended", async () => {
      const user = await createMockUser({ status: "suspended" })
      userRepository.getById.mockReturnValue(Effect.succeed(user))
      userRepository.save.mockReturnValue(Effect.succeed(undefined))

      const command = new SuspendUserCommand(user.id)
      const effect = await handler.execute(command)
      const result = await Effect.runPromise(effect)

      expect(result.status).toBe("suspended")
      const savedUser = userRepository.save.mock.calls[0][0]
      expect(savedUser.domainEvents).toHaveLength(0)
    })
  })

  describe("domain events", () => {
    it("should emit UserSuspendedEvent when an active user is suspended", async () => {
      const user = await createMockUser({ status: "active" })
      userRepository.getById.mockReturnValue(Effect.succeed(user))
      userRepository.save.mockReturnValue(Effect.succeed(undefined))

      const command = new SuspendUserCommand(user.id)
      const effect = await handler.execute(command)
      await Effect.runPromise(effect)

      const savedUser = userRepository.save.mock.calls[0][0]
      const events = savedUser.domainEvents
      expect(events).toHaveLength(1)
      expect(events[0]).toBeInstanceOf(UserSuspendedEvent)
      expect(events[0].userId).toBe(user.id)
    })

    it("should not emit event when user is already suspended", async () => {
      const user = await createMockUser({ status: "suspended" })
      userRepository.getById.mockReturnValue(Effect.succeed(user))
      userRepository.save.mockReturnValue(Effect.succeed(undefined))

      const command = new SuspendUserCommand(user.id)
      const effect = await handler.execute(command)
      await Effect.runPromise(effect)

      const savedUser = userRepository.save.mock.calls[0][0]
      expect(savedUser.domainEvents).toHaveLength(0)
    })
  })

  describe("failure cases", () => {
    it("should fail with NOT_FOUND when user does not exist", async () => {
      userRepository.getById.mockReturnValue(Effect.succeed(null))

      const command = new SuspendUserCommand("nonexistent-id")
      const effect = await handler.execute(command)
      const exit = await Effect.runPromiseExit(effect)

      expect(exit._tag).toBe("Failure")
      expect(userRepository.save).not.toHaveBeenCalled()
    })

    it("should not persist anything when user is not found", async () => {
      userRepository.getById.mockReturnValue(Effect.succeed(null))

      const command = new SuspendUserCommand(new Types.ObjectId().toString())
      const effect = await handler.execute(command)
      const exit = await Effect.runPromiseExit(effect)

      expect(exit._tag).toBe("Failure")
      expect(userRepository.save).not.toHaveBeenCalled()
    })
  })
})
