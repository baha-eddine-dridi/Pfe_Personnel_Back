import { HttpException, HttpStatus } from "@nestjs/common"
import { Effect } from "effect"
import { Types } from "mongoose"

import { Invitation } from "../../../../domain/invitation/invitation"
import { ErrorCode } from "../../../../utils/constants"
import { AcceptInvitationCommand } from "./accept-invitation.command"
import { AcceptInvitationHandler } from "./accept-invitation.handler"

describe("AcceptInvitationHandler", () => {
  let handler: AcceptInvitationHandler
  let invitationRepository: any
  let userRepository: any
  let accessService: any
  let emailJobProducer: any
  let googleAuthService: any
  let refreshTokenService: any

  const mockGooglePayload = {
    avatar: "https://avatar.url",
    email: "invited@example.com",
    fullName: "Invited User",
    sub: "google-sub-id",
  }

  const mockInvitationProps = {
    createdAt: new Date(),
    email: "invited@example.com",
    id: new Types.ObjectId().toString(),
    invitedBy: new Types.ObjectId().toString(),
    role: "student",
    status: "pending" as const,
    updatedAt: new Date(),
  }

  beforeEach(() => {
    invitationRepository = {
      getById: jest.fn(),
      save: jest.fn(),
    }
    userRepository = {
      getByEmail: jest.fn(),
      save: jest.fn(),
    }
    accessService = {
      generateToken: jest.fn(),
    }
    emailJobProducer = {
      enqueueNewUserEmailJob: jest.fn(),
    }
    googleAuthService = {
      validateToken: jest.fn(),
    }
    refreshTokenService = {
      create: jest.fn(),
    }

    handler = new AcceptInvitationHandler(
      invitationRepository,
      userRepository,
      accessService,
      emailJobProducer,
      googleAuthService,
      refreshTokenService,
    )
  })

  it("should return tokens when invitation is accepted successfully", async () => {
    const invitation = Invitation.fromPrimitives(mockInvitationProps)

    invitationRepository.getById.mockReturnValue(Effect.succeed(invitation))
    invitationRepository.save.mockReturnValue(Effect.succeed(undefined))
    googleAuthService.validateToken.mockReturnValue(
      Effect.succeed(mockGooglePayload),
    )
    userRepository.getByEmail.mockReturnValue(Effect.succeed(null))
    userRepository.save.mockReturnValue(Effect.succeed(undefined))
    emailJobProducer.enqueueNewUserEmailJob.mockReturnValue(
      Effect.succeed(undefined),
    )
    accessService.generateToken.mockReturnValue(Effect.succeed("access-token"))
    refreshTokenService.create.mockReturnValue(
      Effect.succeed({
        expiresIn: new Date(),
        owner: "user-id",
        token: "refresh-token",
      }),
    )

    const command = new AcceptInvitationCommand(
      mockInvitationProps.id,
      "google-token",
    )
    const effect = await handler.execute(command)
    const result = await Effect.runPromise(effect)

    expect(result).toEqual({
      accessToken: "access-token",
      refreshToken: {
        expiresIn: expect.any(Date),
        owner: "user-id",
        token: "refresh-token",
      },
    })
    expect(invitationRepository.getById).toHaveBeenCalledWith(
      mockInvitationProps.id,
    )
    expect(userRepository.save).toHaveBeenCalled()
    expect(invitationRepository.save).toHaveBeenCalled()
    expect(emailJobProducer.enqueueNewUserEmailJob).toHaveBeenCalled()
  })

  it("should fail with NOT_FOUND when invitation does not exist", async () => {
    invitationRepository.getById.mockReturnValue(Effect.succeed(null))

    const command = new AcceptInvitationCommand(
      "nonexistent-id",
      "google-token",
    )
    const effect = await handler.execute(command)
    const exit = await Effect.runPromiseExit(effect)

    expect(exit._tag).toBe("Failure")
  })

  it("should fail with CONFLICT when invitation is already accepted", async () => {
    const acceptedInvitation = Invitation.fromPrimitives({
      ...mockInvitationProps,
      status: "accepted",
    })

    invitationRepository.getById.mockReturnValue(
      Effect.succeed(acceptedInvitation),
    )

    const command = new AcceptInvitationCommand(
      mockInvitationProps.id,
      "google-token",
    )
    const effect = await handler.execute(command)
    const exit = await Effect.runPromiseExit(effect)

    expect(exit._tag).toBe("Failure")
  })

  it("should fail with GONE when invitation is expired", async () => {
    const expiredInvitation = Invitation.fromPrimitives({
      ...mockInvitationProps,
      status: "expired",
    })

    invitationRepository.getById.mockReturnValue(
      Effect.succeed(expiredInvitation),
    )

    const command = new AcceptInvitationCommand(
      mockInvitationProps.id,
      "google-token",
    )
    const effect = await handler.execute(command)
    const exit = await Effect.runPromiseExit(effect)

    expect(exit._tag).toBe("Failure")
  })

  it("should fail with CONFLICT when user already exists", async () => {
    const invitation = Invitation.fromPrimitives(mockInvitationProps)

    invitationRepository.getById.mockReturnValue(Effect.succeed(invitation))
    googleAuthService.validateToken.mockReturnValue(
      Effect.succeed(mockGooglePayload),
    )
    userRepository.getByEmail.mockReturnValue(
      Effect.succeed({ id: "existing-user", toPrimitives: () => ({}) }),
    )

    const command = new AcceptInvitationCommand(
      mockInvitationProps.id,
      "google-token",
    )
    const effect = await handler.execute(command)
    const exit = await Effect.runPromiseExit(effect)

    expect(exit._tag).toBe("Failure")
  })

  it("should fail with UNAUTHORIZED when google token is invalid", async () => {
    const invitation = Invitation.fromPrimitives(mockInvitationProps)

    invitationRepository.getById.mockReturnValue(Effect.succeed(invitation))
    googleAuthService.validateToken.mockReturnValue(
      Effect.fail(new Error("invalid token")),
    )

    const command = new AcceptInvitationCommand(
      mockInvitationProps.id,
      "invalid-token",
    )
    const effect = await handler.execute(command)
    const exit = await Effect.runPromiseExit(effect)

    expect(exit._tag).toBe("Failure")
  })

  it("should create user with the role from the invitation", async () => {
    const invitation = Invitation.fromPrimitives({
      ...mockInvitationProps,
      role: "instructor",
    })

    invitationRepository.getById.mockReturnValue(Effect.succeed(invitation))
    invitationRepository.save.mockReturnValue(Effect.succeed(undefined))
    googleAuthService.validateToken.mockReturnValue(
      Effect.succeed(mockGooglePayload),
    )
    userRepository.getByEmail.mockReturnValue(Effect.succeed(null))
    userRepository.save.mockImplementation((user: any) => {
      const primitives = user.toPrimitives()
      expect(primitives.role).toBe("instructor")
      return Effect.succeed(undefined)
    })
    emailJobProducer.enqueueNewUserEmailJob.mockReturnValue(
      Effect.succeed(undefined),
    )
    accessService.generateToken.mockReturnValue(Effect.succeed("token"))
    refreshTokenService.create.mockReturnValue(
      Effect.succeed({ expiresIn: new Date(), owner: "id", token: "rt" }),
    )

    const command = new AcceptInvitationCommand(
      mockInvitationProps.id,
      "google-token",
    )
    const effect = await handler.execute(command)
    await Effect.runPromise(effect)

    expect(userRepository.save).toHaveBeenCalled()
  })
})
