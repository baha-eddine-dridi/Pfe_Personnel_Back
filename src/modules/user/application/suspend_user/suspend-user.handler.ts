import { Inject } from "@nestjs/common"
import { CommandHandler, ICommandHandler } from "@nestjs/cqrs"
import { Effect } from "effect"
import { Repositories } from "src/utils/constants"

import { UserNotFoundError } from "../../../../domain/user/errors/user-not-found"
import type { UserRepository } from "../../../../infrastructure/user/user.repository"
import { SuspendUserCommand } from "./suspend-user.command"

@CommandHandler(SuspendUserCommand)
export class SuspendUserHandler implements ICommandHandler<SuspendUserCommand> {
  constructor(
    @Inject(Repositories.USER)
    private readonly userRepository: UserRepository,
  ) {}

  async execute(command: SuspendUserCommand) {
    const self = this

    return Effect.gen(function* (_) {
      const user = yield* _(self.userRepository.getById(command.userId))

      if (!user) {
        return yield* _(
          Effect.fail(new UserNotFoundError({ userId: command.userId })),
        )
      }

      const suspended = user.suspend()

      yield* _(self.userRepository.save(suspended))

      return {
        status: suspended.toPrimitives().status,
        userId: suspended.id,
      }
    })
  }
}
