import { Inject } from "@nestjs/common"
import { CommandHandler, ICommandHandler } from "@nestjs/cqrs"
import { Effect } from "effect"
import { Repositories } from "src/utils/constants"

import { CohortNotFoundError } from "../../../../domain/cohort/errors/cohort-not-found"
import { InstructorAlreadyAssignedError } from "../../../../domain/cohort/errors/instructor-already-assigned"
import type { CohortRepository } from "../../../../infrastructure/cohort/cohort.repository"
import type { CohortInstructorRepository } from "../../../../infrastructure/cohort/cohort-instructor.repository"
import { AddCohortInstructorCommand } from "./add-cohort-instructor.command"

@CommandHandler(AddCohortInstructorCommand)
export class AddCohortInstructorHandler implements ICommandHandler<AddCohortInstructorCommand> {
  constructor(
    @Inject(Repositories.COHORT)
    private readonly cohortRepository: CohortRepository,
    @Inject(Repositories.COHORT_INSTRUCTOR)
    private readonly cohortInstructorRepository: CohortInstructorRepository,
  ) {}

  async execute(command: AddCohortInstructorCommand) {
    const self = this

    return Effect.gen(function* (_) {
      const cohort = yield* _(self.cohortRepository.findById(command.cohortId))

      if (!cohort) {
        return yield* _(
          Effect.fail(new CohortNotFoundError({ cohortId: command.cohortId })),
        )
      }

      const existing = yield* _(
        self.cohortInstructorRepository.findByCohortAndInstructor(
          command.cohortId,
          command.userId,
        ),
      )

      if (existing) {
        return yield* _(
          Effect.fail(
            new InstructorAlreadyAssignedError({
              cohortId: command.cohortId,
              instructorId: command.userId,
            }),
          ),
        )
      }

      const updated = cohort.addInstructor(command.userId)

      yield* _(
        self.cohortInstructorRepository.save(command.cohortId, command.userId),
      )
      yield* _(self.cohortRepository.save(updated))

      return {
        cohortId: command.cohortId,
        userId: command.userId,
      }
    })
  }
}
