import { Inject } from "@nestjs/common"
import { CommandHandler, ICommandHandler } from "@nestjs/cqrs"
import { Effect } from "effect"
import { Types } from "mongoose"
import { Repositories, Services } from "src/utils/constants"

import { User } from "../../../domain/user/user"
import type { UserRepository } from "../../../infrastructure/user/user.repository"
import { AccessService, BaseToken } from "../../access/access.service"
import { EmailJobProducer } from "../../email/email-job.producer"
import { RefreshTokenService } from "../../refresh/refresh-token.service"
import { GoogleAuthService } from "../google-auth.service"
import { AccountSuspendedError } from "./errors/account-suspended.error"
import { LoginWithGoogleCommand } from "./login-with-google.command"

@CommandHandler(LoginWithGoogleCommand)
export class LoginWithGoogleHandler implements ICommandHandler<LoginWithGoogleCommand> {
  constructor(
    @Inject(Repositories.USER)
    private readonly userRepository: UserRepository,
    private readonly accessService: AccessService,
    private readonly emailJobProducer: EmailJobProducer,
    private readonly googleAuthService: GoogleAuthService,
    @Inject(Services.REFRESH_TOKEN)
    private readonly refreshTokenService: RefreshTokenService,
  ) {}

  async execute(command: LoginWithGoogleCommand) {
    const { googleToken } = command
    const self = this

    return Effect.gen(function* (_) {
      const googlePayload = yield* _(
        self.googleAuthService.validateToken(googleToken),
      )

      const existingUser = yield* _(
        self.userRepository.getByEmail(googlePayload.email),
      )

      const user =
        existingUser ??
        (yield* _(
          Effect.map(
            User.create({
              avatar: googlePayload.avatar,
              email: googlePayload.email,
              fullName: googlePayload.fullName,
              id: new Types.ObjectId().toString(),
              provider: "google",
              role: "student",
            }),
            (created) => {
              const createdPrimitives = created.toPrimitives()
              void Effect.runPromise(self.userRepository.save(created))
              void Effect.runPromise(
                self.emailJobProducer.enqueueNewUserEmailJob({
                  email: createdPrimitives.email,
                  fullName: createdPrimitives.fullName,
                  userId: createdPrimitives.id,
                }),
              )
              return created
            },
          ),
        ))

      // Block suspended users from logging in
      const userPrimitives = user.toPrimitives()
      if (userPrimitives.status === "suspended") {
        yield* _(Effect.fail(new AccountSuspendedError()))
      }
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
