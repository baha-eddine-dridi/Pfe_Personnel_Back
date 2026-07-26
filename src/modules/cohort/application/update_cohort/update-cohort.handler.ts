import { Inject } from "@nestjs/common"
import { CommandHandler, ICommandHandler } from "@nestjs/cqrs"
import { Effect } from "effect"
import { Repositories } from "src/utils/constants"

import { CohortNotFoundError } from "../../../../domain/cohort/errors/cohort-not-found"
import type { CohortRepository } from "../../../../infrastructure/cohort/cohort.repository"
import { UpdateCohortCommand } from "./update-cohort.command"

@CommandHandler(UpdateCohortCommand)
export class UpdateCohortHandler implements ICommandHandler<UpdateCohortCommand> {
  constructor(
    @Inject(Repositories.COHORT)
    private readonly cohortRepository: CohortRepository,
  ) {}

  async execute(command: UpdateCohortCommand) {
    const self = this

    return Effect.gen(function* (_) {
      const cohort = yield* _(self.cohortRepository.findById(command.cohortId))

      if (!cohort) {
        return yield* _(
          Effect.fail(new CohortNotFoundError({ cohortId: command.cohortId })),
        )
      }

      const updated = cohort.updateDetails({
        endDate: command.endDate,
        name: command.name,
        startDate: command.startDate,
      })

      yield* _(self.cohortRepository.save(updated))

      const data = updated.toPrimitives()
      return {
        cohortId: data.id,
        endDate: data.endDate,
        name: data.name,
        startDate: data.startDate,
        status: data.status,
      }
    })
  }
}
