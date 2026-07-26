import { Inject } from "@nestjs/common"
import { CommandHandler, ICommandHandler } from "@nestjs/cqrs"
import { Effect } from "effect"
import { Repositories } from "src/utils/constants"

import { CohortInstructorNotFoundError } from "../../../../domain/cohort/errors/cohort-instructor-not-found"
import { CohortNotFoundError } from "../../../../domain/cohort/errors/cohort-not-found"
import type { CohortRepository } from "../../../../infrastructure/cohort/cohort.repository"
import type { CohortInstructorRepository } from "../../../../infrastructure/cohort/cohort-instructor.repository"
import { RemoveCohortInstructorCommand } from "./remove-cohort-instructor.command"

@CommandHandler(RemoveCohortInstructorCommand)
export class RemoveCohortInstructorHandler implements ICommandHandler<RemoveCohortInstructorCommand> {
  constructor(
    @Inject(Repositories.COHORT)
    private readonly cohortRepository: CohortRepository,
    @Inject(Repositories.COHORT_INSTRUCTOR)
    private readonly cohortInstructorRepository: CohortInstructorRepository,
  ) {}

  async execute(command: RemoveCohortInstructorCommand) {
    const self = this

    return Effect.gen(function* (_) {
      const cohort = yield* _(self.cohortRepository.findById(command.cohortId))

      if (!cohort) {
        return yield* _(
          Effect.fail(new CohortNotFoundError({ cohortId: command.cohortId })),
        )
      }

      const deleted = yield* _(
        self.cohortInstructorRepository.softDelete(
          command.cohortId,
          command.userId,
        ),
      )

      if (!deleted) {
        return yield* _(
          Effect.fail(
            new CohortInstructorNotFoundError({
              cohortId: command.cohortId,
              instructorId: command.userId,
            }),
          ),
        )
      }

      const updated = cohort.removeInstructor(command.userId)
      yield* _(self.cohortRepository.save(updated))

      return { cohortId: command.cohortId, userId: command.userId }
    })
  }
}
