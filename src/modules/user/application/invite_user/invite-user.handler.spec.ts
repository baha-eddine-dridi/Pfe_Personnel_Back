import { Effect } from "effect"
import { Types } from "mongoose"

import { Invitation } from "../../../../domain/invitation/invitation"
import { InviteUserCommand } from "./invite-user.command"
import { InviteUserHandler } from "./invite-user.handler"

describe("InviteUserHandler", () => {
  let handler: InviteUserHandler
  let invitationRepository: any
  let userRepository: any
  let emailJobProducer: any

  beforeEach(() => {
    invitationRepository = {
      existsByEmail: jest.fn(),
      save: jest.fn(),
    }
    userRepository = {
      getByEmail: jest.fn(),
    }
    emailJobProducer = {
      enqueueInvitationEmail: jest.fn(),
    }

    handler = new InviteUserHandler(
      invitationRepository,
      userRepository,
      emailJobProducer,
    )
  })

  it("should create invitation and queue email when valid", async () => {
    userRepository.getByEmail.mockReturnValue(Effect.succeed(null))
    invitationRepository.existsByEmail.mockReturnValue(Effect.succeed(false))
    invitationRepository.save.mockReturnValue(Effect.succeed(undefined))
    emailJobProducer.enqueueInvitationEmail.mockReturnValue(
      Effect.succeed(undefined),
    )

    const command = new InviteUserCommand(
      "new@example.com",
      "student",
      "admin-id",
    )
    const effect = await handler.execute(command)
    const result = await Effect.runPromise(effect)

    expect(result).toMatchObject({
      email: "new@example.com",
      role: "student",
      status: "pending",
    })
    expect(result.id).toBeDefined()
    expect(invitationRepository.save).toHaveBeenCalled()
    expect(emailJobProducer.enqueueInvitationEmail).toHaveBeenCalledWith(
      expect.objectContaining({ email: "new@example.com", role: "student" }),
    )
  })

  it("should fail with CONFLICT when user already exists with email", async () => {
    userRepository.getByEmail.mockReturnValue(
      Effect.succeed({ id: "existing", toPrimitives: () => ({}) }),
    )

    const command = new InviteUserCommand(
      "existing@example.com",
      "student",
      "admin-id",
    )
    const effect = await handler.execute(command)
    const exit = await Effect.runPromiseExit(effect)

    expect(exit._tag).toBe("Failure")
    expect(invitationRepository.save).not.toHaveBeenCalled()
  })

  it("should fail with CONFLICT when pending invitation already exists", async () => {
    userRepository.getByEmail.mockReturnValue(Effect.succeed(null))
    invitationRepository.existsByEmail.mockReturnValue(Effect.succeed(true))

    const command = new InviteUserCommand(
      "pending@example.com",
      "student",
      "admin-id",
    )
    const effect = await handler.execute(command)
    const exit = await Effect.runPromiseExit(effect)

    expect(exit._tag).toBe("Failure")
    expect(invitationRepository.save).not.toHaveBeenCalled()
  })

  it("should normalize email to lowercase", async () => {
    userRepository.getByEmail.mockReturnValue(Effect.succeed(null))
    invitationRepository.existsByEmail.mockReturnValue(Effect.succeed(false))
    invitationRepository.save.mockReturnValue(Effect.succeed(undefined))
    emailJobProducer.enqueueInvitationEmail.mockReturnValue(
      Effect.succeed(undefined),
    )

    const command = new InviteUserCommand(
      "USER@Example.COM",
      "admin",
      "admin-id",
    )
    const effect = await handler.execute(command)
    const result = await Effect.runPromise(effect)

    expect(result.email).toBe("user@example.com")
  })
})
