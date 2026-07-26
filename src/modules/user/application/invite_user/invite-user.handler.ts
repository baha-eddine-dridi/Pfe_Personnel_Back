import { Inject } from "@nestjs/common"
import { CommandHandler, ICommandHandler } from "@nestjs/cqrs"
import { Effect } from "effect"
import { Types } from "mongoose"
import { Repositories } from "src/utils/constants"

import { Invitation } from "../../../../domain/invitation/invitation"
import { UserAlreadyExistsError } from "../../../../domain/user/errors/user-already-exists"
import type { InvitationRepository } from "../../../../infrastructure/invitation/invitation.repository"
import type { UserRepository } from "../../../../infrastructure/user/user.repository"
import { EmailJobProducer } from "../../../email/email-job.producer"
import { InviteUserCommand } from "./invite-user.command"

@CommandHandler(InviteUserCommand)
export class InviteUserHandler implements ICommandHandler<InviteUserCommand> {
  constructor(
    @Inject(Repositories.INVITATION)
    private readonly invitationRepository: InvitationRepository,
    @Inject(Repositories.USER)
    private readonly userRepository: UserRepository,
    private readonly emailJobProducer: EmailJobProducer,
  ) {}

  async execute(command: InviteUserCommand) {
    const self = this

    return Effect.gen(function* (_) {
      // Check if user already exists with this email
      const existingUser = yield* _(
        self.userRepository.getByEmail(command.email),
      )
      if (existingUser) {
        return yield* _(
          Effect.fail(new UserAlreadyExistsError({ email: command.email })),
        )
      }

      // Check if pending invitation already exists
      const exists = yield* _(
        self.invitationRepository.existsByEmail(command.email),
      )
      if (exists) {
        return yield* _(
          Effect.fail(new UserAlreadyExistsError({ email: command.email })),
        )
      }

      // Create invitation
      const id = new Types.ObjectId().toString()
      const invitation = yield* _(
        Invitation.create({
          email: command.email,
          id,
          invitedBy: command.invitedBy,
          role: command.role as "admin" | "instructor" | "student",
        }),
      )

      // Persist
      yield* _(self.invitationRepository.save(invitation))

      // Queue invitation email
      yield* _(
        self.emailJobProducer.enqueueInvitationEmail({
          email: command.email,
          invitationId: id,
          role: command.role,
        }),
      )

      const primitives = invitation.toPrimitives()
      return {
        email: primitives.email,
        id: primitives.id,
        role: primitives.role,
        status: primitives.status,
      }
    })
  }
}
