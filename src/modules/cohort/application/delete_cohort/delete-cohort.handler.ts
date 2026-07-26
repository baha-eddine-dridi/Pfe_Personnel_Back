import { Inject } from "@nestjs/common"
import { CommandHandler, ICommandHandler } from "@nestjs/cqrs"
import { Effect } from "effect"
import { Repositories } from "src/utils/constants"

import { CohortNotFoundError } from "../../../../domain/cohort/errors/cohort-not-found"
import type { CohortRepository } from "../../../../infrastructure/cohort/cohort.repository"
import { DeleteCohortCommand } from "./delete-cohort.command"

@CommandHandler(DeleteCohortCommand)
export class DeleteCohortHandler implements ICommandHandler<DeleteCohortCommand> {
  constructor(
    @Inject(Repositories.COHORT)
    private readonly cohortRepository: CohortRepository,
  ) {}

  async execute(command: DeleteCohortCommand) {
    const self = this

    return Effect.gen(function* (_) {
      const cohort = yield* _(self.cohortRepository.findById(command.cohortId))

      if (!cohort) {
        return yield* _(
          Effect.fail(new CohortNotFoundError({ cohortId: command.cohortId })),
        )
      }

      yield* _(self.cohortRepository.softDelete(command.cohortId))

      return { cohortId: command.cohortId }
    })
  }
}
