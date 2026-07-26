import { Inject } from "@nestjs/common"
import { CommandHandler, ICommandHandler } from "@nestjs/cqrs"
import { Effect } from "effect"
import { Repositories } from "src/utils/constants"

import { UserNotFoundError } from "../../../../domain/user/errors/user-not-found"
import type { UserRepository } from "../../../../infrastructure/user/user.repository"
import { ChangeUserRoleCommand } from "./change-role.command"

@CommandHandler(ChangeUserRoleCommand)
export class ChangeUserRoleHandler implements ICommandHandler<ChangeUserRoleCommand> {
  constructor(
    @Inject(Repositories.USER)
    private readonly userRepository: UserRepository,
  ) {}

  async execute(command: ChangeUserRoleCommand) {
    const self = this

    return Effect.gen(function* (_) {
      const user = yield* _(self.userRepository.getById(command.userId))

      if (!user) {
        return yield* _(
          Effect.fail(new UserNotFoundError({ userId: command.userId })),
        )
      }

      const updated = user.changeRole(
        command.newRole as "admin" | "instructor" | "student",
      )
      yield* _(self.userRepository.save(updated))
    })
  }
}
