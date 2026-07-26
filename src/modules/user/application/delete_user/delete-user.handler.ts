import { Inject } from "@nestjs/common"
import { CommandHandler, ICommandHandler } from "@nestjs/cqrs"
import { Effect } from "effect"
import { Repositories } from "src/utils/constants"

import { UserNotFoundError } from "../../../../domain/user/errors/user-not-found"
import type { UserRepository } from "../../../../infrastructure/user/user.repository"
import { DeleteUserCommand } from "./delete-user.command"

@CommandHandler(DeleteUserCommand)
export class DeleteUserHandler implements ICommandHandler<DeleteUserCommand> {
  constructor(
    @Inject(Repositories.USER)
    private readonly userRepository: UserRepository,
  ) {}

  async execute(command: DeleteUserCommand) {
    const self = this

    return Effect.gen(function* (_) {
      const user = yield* _(self.userRepository.getById(command.userId))

      if (!user) {
        return yield* _(
          Effect.fail(new UserNotFoundError({ userId: command.userId })),
        )
      }

      const deleted = user.markDeleted()
      yield* _(self.userRepository.save(deleted))
    })
  }
}
