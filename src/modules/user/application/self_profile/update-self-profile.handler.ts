import { Inject } from "@nestjs/common"
import { CommandHandler, ICommandHandler } from "@nestjs/cqrs"
import { Effect } from "effect"
import { Repositories } from "src/utils/constants"

import { UserNotFoundError } from "../../../../domain/user/errors/user-not-found"
import type { UserRepository } from "../../../../infrastructure/user/user.repository"
import { UpdateSelfProfileCommand } from "./update-self-profile.command"

@CommandHandler(UpdateSelfProfileCommand)
export class UpdateSelfProfileHandler implements ICommandHandler<UpdateSelfProfileCommand> {
  constructor(
    @Inject(Repositories.USER)
    private readonly userRepository: UserRepository,
  ) {}

  async execute(command: UpdateSelfProfileCommand) {
    const self = this

    return Effect.gen(function* (_) {
      const user = yield* _(self.userRepository.getById(command.userId))

      if (!user) {
        return yield* _(
          Effect.fail(new UserNotFoundError({ userId: command.userId })),
        )
      }

      const updated = user.withUpdatedSelfProfile({
        avatar: command.avatarUrl,
        fullName: command.fullName,
      })

      yield* _(self.userRepository.save(updated))

      const primitives = updated.toPrimitives()

      return {
        avatarUrl: primitives.avatar,
        email: primitives.email,
        fullName: primitives.fullName,
        id: primitives.id,
        role: primitives.role,
        status: primitives.status,
      }
    })
  }
}
