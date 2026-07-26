import { Inject } from "@nestjs/common"
import { CommandHandler, ICommandHandler } from "@nestjs/cqrs"
import { Effect } from "effect"
import { Repositories } from "src/utils/constants"

import { CohortAlreadyFinishedError } from "../../../../domain/cohort/errors/cohort-already-finished"
import { CohortNotFoundError } from "../../../../domain/cohort/errors/cohort-not-found"
import type { CohortRepository } from "../../../../infrastructure/cohort/cohort.repository"
import { EndCohortCommand } from "./end-cohort.command"

@CommandHandler(EndCohortCommand)
export class EndCohortHandler implements ICommandHandler<EndCohortCommand> {
  constructor(
    @Inject(Repositories.COHORT)
    private readonly cohortRepository: CohortRepository,
  ) {}

  async execute(command: EndCohortCommand) {
    const self = this

    return Effect.gen(function* (_) {
      const cohort = yield* _(self.cohortRepository.findById(command.cohortId))

      if (!cohort) {
        return yield* _(
          Effect.fail(new CohortNotFoundError({ cohortId: command.cohortId })),
        )
      }

      if (cohort.isFinished()) {
        return yield* _(Effect.fail(new CohortAlreadyFinishedError()))
      }

      const ended = cohort.endCohort()

      yield* _(self.cohortRepository.save(ended))

      const data = ended.toPrimitives()
      return {
        cohortId: data.id,
        status: data.status,
      }
    })
  }
}
