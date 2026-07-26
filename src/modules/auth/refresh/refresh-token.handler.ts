import { Inject } from "@nestjs/common"
import { CommandHandler, ICommandHandler } from "@nestjs/cqrs"
import { Effect } from "effect"
import { Repositories, Services } from "src/utils/constants"

import type { UserRepository } from "../../../infrastructure/user/user.repository"
import { AccessService, BaseToken } from "../../access/access.service"
import { RefreshTokenService } from "../../refresh/refresh-token.service"
import { RefreshTokenCache } from "../../refresh/refresh-token-cache"
import { RefreshTokenCommand } from "./refresh-token.command"

@CommandHandler(RefreshTokenCommand)
export class RefreshTokenHandler implements ICommandHandler<RefreshTokenCommand> {
  constructor(
    @Inject(Repositories.USER)
    private readonly userRepository: UserRepository,
    private readonly accessService: AccessService,
    @Inject(Services.REFRESH_TOKEN)
    private readonly refreshTokenService: RefreshTokenService,
    @Inject(Services.REFRESH_TOKEN_CACHE)
    private readonly refreshTokenCache: RefreshTokenCache,
  ) {}

  async execute(command: RefreshTokenCommand) {
    const { refreshToken } = command
    const self = this

    return Effect.gen(function* (_) {
      const cached = yield* _(self.refreshTokenCache.get(refreshToken))

      if (!cached) {
        return yield* _(Effect.fail("invalid_refresh_token" as const))
      }

      const user = yield* _(self.userRepository.getById(cached.owner))

      if (!user) {
        return yield* _(Effect.fail("user_not_found" as const))
      }

      yield* _(self.refreshTokenCache.remove(refreshToken))

      const userPrimitives = user.toPrimitives()
      const accessPayload: BaseToken = {
        isConfirmed: userPrimitives.status === "active",
        role: userPrimitives.role,
        userId: userPrimitives.id,
      }

      const accessToken = yield* _(
        self.accessService.generateToken(accessPayload),
      )

      const newRefreshToken = yield* _(
        self.refreshTokenService.create(userPrimitives.id),
      )

      return {
        accessToken,
        refreshToken: newRefreshToken,
      }
    })
  }
}
