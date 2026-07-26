import { Effect } from "effect"
import { Types } from "mongoose"

import { UserRoleChangedEvent } from "../../../../domain/user/events/user-role-changed.event"
import { User } from "../../../../domain/user/user"
import { ChangeUserRoleCommand } from "./change-role.command"
import { ChangeUserRoleHandler } from "./change-role.handler"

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

describe("ChangeUserRoleHandler", () => {
  let handler: ChangeUserRoleHandler
  let userRepository: any

  beforeEach(() => {
    userRepository = {
      getById: jest.fn(),
      save: jest.fn(),
    }

    handler = new ChangeUserRoleHandler(userRepository)
  })

  describe("successful role change", () => {
    it("should change user role from student to instructor", async () => {
      const user = await createMockUser({ role: "student" })
      userRepository.getById.mockReturnValue(Effect.succeed(user))
      userRepository.save.mockReturnValue(Effect.succeed(undefined))

      const command = new ChangeUserRoleCommand(user.id, "instructor")
      const effect = await handler.execute(command)
      await Effect.runPromise(effect)

      expect(userRepository.save).toHaveBeenCalled()
      const savedUser = userRepository.save.mock.calls[0][0]
      expect(savedUser.toPrimitives().role).toBe("instructor")
    })

    it("should change user role from student to admin", async () => {
      const user = await createMockUser({ role: "student" })
      userRepository.getById.mockReturnValue(Effect.succeed(user))
      userRepository.save.mockReturnValue(Effect.succeed(undefined))

      const command = new ChangeUserRoleCommand(user.id, "admin")
      const effect = await handler.execute(command)
      await Effect.runPromise(effect)

      const savedUser = userRepository.save.mock.calls[0][0]
      expect(savedUser.toPrimitives().role).toBe("admin")
    })

    it("should change user role from admin to student", async () => {
      const user = await createMockUser({ role: "admin" })
      userRepository.getById.mockReturnValue(Effect.succeed(user))
      userRepository.save.mockReturnValue(Effect.succeed(undefined))

      const command = new ChangeUserRoleCommand(user.id, "student")
      const effect = await handler.execute(command)
      await Effect.runPromise(effect)

      const savedUser = userRepository.save.mock.calls[0][0]
      expect(savedUser.toPrimitives().role).toBe("student")
    })

    it("should change user role from instructor to admin", async () => {
      const user = await createMockUser({ role: "instructor" })
      userRepository.getById.mockReturnValue(Effect.succeed(user))
      userRepository.save.mockReturnValue(Effect.succeed(undefined))

      const command = new ChangeUserRoleCommand(user.id, "admin")
      const effect = await handler.execute(command)
      await Effect.runPromise(effect)

      const savedUser = userRepository.save.mock.calls[0][0]
      expect(savedUser.toPrimitives().role).toBe("admin")
    })

    it("should persist the updated user via repository", async () => {
      const user = await createMockUser({ role: "student" })
      userRepository.getById.mockReturnValue(Effect.succeed(user))
      userRepository.save.mockReturnValue(Effect.succeed(undefined))

      const command = new ChangeUserRoleCommand(user.id, "instructor")
      const effect = await handler.execute(command)
      await Effect.runPromise(effect)

      expect(userRepository.save).toHaveBeenCalledTimes(1)
    })

    it("should update the updatedAt timestamp", async () => {
      const user = await createMockUser({ role: "student" })
      const originalUpdatedAt = user.toPrimitives().updatedAt
      userRepository.getById.mockReturnValue(Effect.succeed(user))
      userRepository.save.mockReturnValue(Effect.succeed(undefined))

      const command = new ChangeUserRoleCommand(user.id, "admin")
      const effect = await handler.execute(command)
      await Effect.runPromise(effect)

      const savedUser = userRepository.save.mock.calls[0][0]
      expect(
        savedUser.toPrimitives().updatedAt.getTime(),
      ).toBeGreaterThanOrEqual(originalUpdatedAt.getTime())
    })
  })

  describe("no-op when role is unchanged", () => {
    it("should not emit event when assigning the same role", async () => {
      const user = await createMockUser({ role: "admin" })
      userRepository.getById.mockReturnValue(Effect.succeed(user))
      userRepository.save.mockReturnValue(Effect.succeed(undefined))

      const command = new ChangeUserRoleCommand(user.id, "admin")
      const effect = await handler.execute(command)
      await Effect.runPromise(effect)

      const savedUser = userRepository.save.mock.calls[0][0]
      expect(savedUser.domainEvents).toHaveLength(0)
    })
  })

  describe("domain events", () => {
    it("should emit UserRoleChangedEvent with correct previous and new role", async () => {
      const user = await createMockUser({ role: "student" })
      userRepository.getById.mockReturnValue(Effect.succeed(user))
      userRepository.save.mockReturnValue(Effect.succeed(undefined))

      const command = new ChangeUserRoleCommand(user.id, "instructor")
      const effect = await handler.execute(command)
      await Effect.runPromise(effect)

      const savedUser = userRepository.save.mock.calls[0][0]
      const events = savedUser.domainEvents
      expect(events).toHaveLength(1)
      expect(events[0]).toBeInstanceOf(UserRoleChangedEvent)
      expect(events[0].previousRole).toBe("student")
      expect(events[0].newRole).toBe("instructor")
      expect(events[0].userId).toBe(user.id)
    })

    it("should not emit event when role is unchanged", async () => {
      const user = await createMockUser({ role: "instructor" })
      userRepository.getById.mockReturnValue(Effect.succeed(user))
      userRepository.save.mockReturnValue(Effect.succeed(undefined))

      const command = new ChangeUserRoleCommand(user.id, "instructor")
      const effect = await handler.execute(command)
      await Effect.runPromise(effect)

      const savedUser = userRepository.save.mock.calls[0][0]
      expect(savedUser.domainEvents).toHaveLength(0)
    })
  })

  describe("failure cases", () => {
    it("should fail with NOT_FOUND when user does not exist", async () => {
      userRepository.getById.mockReturnValue(Effect.succeed(null))

      const command = new ChangeUserRoleCommand("nonexistent-id", "admin")
      const effect = await handler.execute(command)
      const exit = await Effect.runPromiseExit(effect)

      expect(exit._tag).toBe("Failure")
      expect(userRepository.save).not.toHaveBeenCalled()
    })

    it("should not modify any data when user is not found", async () => {
      userRepository.getById.mockReturnValue(Effect.succeed(null))

      const command = new ChangeUserRoleCommand(
        new Types.ObjectId().toString(),
        "student",
      )
      const effect = await handler.execute(command)
      const exit = await Effect.runPromiseExit(effect)

      expect(exit._tag).toBe("Failure")
      expect(userRepository.save).not.toHaveBeenCalled()
    })
  })

  describe("command validation", () => {
    it("should accept 'admin' as a valid role", () => {
      const command = new ChangeUserRoleCommand("user-id", "admin")
      expect(command.newRole).toBe("admin")
    })

    it("should accept 'instructor' as a valid role", () => {
      const command = new ChangeUserRoleCommand("user-id", "instructor")
      expect(command.newRole).toBe("instructor")
    })

    it("should accept 'student' as a valid role", () => {
      const command = new ChangeUserRoleCommand("user-id", "student")
      expect(command.newRole).toBe("student")
    })
  })
})
