import { Inject } from "@nestjs/common"
import { CommandHandler, ICommandHandler } from "@nestjs/cqrs"
import { Effect } from "effect"
import { Types } from "mongoose"
import { Repositories, Services } from "src/utils/constants"

import { InvitationNotFoundError } from "../../../../domain/invitation/errors/invitation-not-found"
import { User } from "../../../../domain/user/user"
import type { InvitationRepository } from "../../../../infrastructure/invitation/invitation.repository"
import type { UserRepository } from "../../../../infrastructure/user/user.repository"
import { GoogleAuthFailedError } from "../../../../shared/domain/errors/google-auth-failed"
import { AccessService, BaseToken } from "../../../access/access.service"
import { GoogleAuthService } from "../../../auth/google-auth.service"
import { EmailJobProducer } from "../../../email/email-job.producer"
import { RefreshTokenService } from "../../../refresh/refresh-token.service"
import { AcceptInvitationCommand } from "./accept-invitation.command"

@CommandHandler(AcceptInvitationCommand)
export class AcceptInvitationHandler implements ICommandHandler<AcceptInvitationCommand> {
  constructor(
    @Inject(Repositories.INVITATION)
    private readonly invitationRepository: InvitationRepository,
    @Inject(Repositories.USER)
    private readonly userRepository: UserRepository,
    private readonly accessService: AccessService,
    private readonly emailJobProducer: EmailJobProducer,
    private readonly googleAuthService: GoogleAuthService,
    @Inject(Services.REFRESH_TOKEN)
    private readonly refreshTokenService: RefreshTokenService,
  ) {}

  async execute(command: AcceptInvitationCommand) {
    const self = this

    return Effect.gen(function* (_) {
      // 1. Verify invitation exists
      const invitation = yield* _(
        self.invitationRepository.getById(command.invitationId),
      )

      if (!invitation) {
        return yield* _(
          Effect.fail(
            new InvitationNotFoundError({ invitationId: command.invitationId }),
          ),
        )
      }

      // 2. Verify invitation is still valid (pending)
      const accepted = yield* _(invitation.accept())

      // 3. Validate Google token to get user info
      const googlePayload = yield* _(
        Effect.mapError(
          self.googleAuthService.validateToken(command.googleToken),
          () => new GoogleAuthFailedError(),
        ),
      )

      // 4. Check if user already exists
      const existingUser = yield* _(
        self.userRepository.getByEmail(googlePayload.email),
      )

      const invitationData = accepted.toPrimitives()

      let user: User

      if (existingUser) {
        // User already registered (e.g. as student) — upgrade their role to the invited role
        user = existingUser.changeRole(
          invitationData.role as "admin" | "instructor" | "student",
        )
        yield* _(self.userRepository.save(user))
      } else {
        // 5. Create user with the invited role
        user = yield* _(
          User.create({
            avatar: googlePayload.avatar,
            email: googlePayload.email,
            fullName: googlePayload.fullName,
            id: new Types.ObjectId().toString(),
            provider: "google",
            role: invitationData.role,
          }),
        )

        // 6. Persist user
        yield* _(self.userRepository.save(user))
      }

      // 7. Mark invitation as accepted
      yield* _(self.invitationRepository.save(accepted))

      // 8. Send welcome email
      const userPrimitives = user.toPrimitives()
      yield* _(
        self.emailJobProducer.enqueueNewUserEmailJob({
          email: userPrimitives.email,
          fullName: userPrimitives.fullName,
          userId: userPrimitives.id,
        }),
      )

      // 9. Generate tokens
      const accessPayload: BaseToken = {
        isConfirmed: userPrimitives.status === "active",
        role: userPrimitives.role,
        userId: userPrimitives.id,
      }

      const accessToken = yield* _(
        self.accessService.generateToken(accessPayload),
      )
      const refreshToken = yield* _(self.refreshTokenService.create(user.id))

      return {
        accessToken,
        refreshToken,
      }
    })
  }
}
