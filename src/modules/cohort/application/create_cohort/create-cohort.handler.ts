import { Inject } from "@nestjs/common"
import { CommandHandler, ICommandHandler } from "@nestjs/cqrs"
import { Effect } from "effect"
import { Types } from "mongoose"
import { Repositories } from "src/utils/constants"

import { Cohort } from "../../../../domain/cohort/cohort"
import type { CohortRepository } from "../../../../infrastructure/cohort/cohort.repository"
import { CreateCohortCommand } from "./create-cohort.command"

@CommandHandler(CreateCohortCommand)
export class CreateCohortHandler implements ICommandHandler<CreateCohortCommand> {
  constructor(
    @Inject(Repositories.COHORT)
    private readonly cohortRepository: CohortRepository,
  ) {}

  async execute(command: CreateCohortCommand) {
    const self = this

    return Effect.gen(function* (_) {
      const cohort = yield* _(
        Cohort.startCohort({
          courseId: command.courseId,
          endDate: command.endDate,
          id: new Types.ObjectId().toString(),
          name: command.name,
          startDate: command.startDate,
        }),
      )

      // save() persists the cohort and publishes CohortCreatedEvent
      // → CohortCreatedHandler picks it up to auto-enroll waitlisted students
      yield* _(self.cohortRepository.save(cohort))

      const data = cohort.toPrimitives()
      return {
        cohortId: data.id,
        courseId: data.courseId,
        endDate: data.endDate,
        name: data.name,
        startDate: data.startDate,
        status: data.status,
      }
    })
  }
}
