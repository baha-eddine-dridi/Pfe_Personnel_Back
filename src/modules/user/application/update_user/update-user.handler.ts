import { Inject } from "@nestjs/common"
import { CommandHandler, ICommandHandler } from "@nestjs/cqrs"
import { Effect } from "effect"
import { Repositories } from "src/utils/constants"

import { UserNotFoundError } from "../../../../domain/user/errors/user-not-found"
import type { UserRepository } from "../../../../infrastructure/user/user.repository"
import { UpdateUserCommand } from "./update-user.command"

@CommandHandler(UpdateUserCommand)
export class UpdateUserHandler implements ICommandHandler<UpdateUserCommand> {
  constructor(
    @Inject(Repositories.USER)
    private readonly userRepository: UserRepository,
  ) {}

  async execute(command: UpdateUserCommand) {
    const self = this

    return Effect.gen(function* (_) {
      const user = yield* _(self.userRepository.getById(command.userId))

      if (!user) {
        return yield* _(
          Effect.fail(new UserNotFoundError({ userId: command.userId })),
        )
      }

      const updated = user.withUpdatedProfile({
        fullName: command.fullName,
        status: command.status as "active" | "suspended" | undefined,
      })

      yield* _(self.userRepository.save(updated))

      return updated.toPrimitives()
    })
  }
}
