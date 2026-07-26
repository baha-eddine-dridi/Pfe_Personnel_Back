import { Inject } from "@nestjs/common"
import { IQueryHandler, QueryHandler } from "@nestjs/cqrs"
import { Effect } from "effect"
import { Repositories } from "src/utils/constants"

import type { CohortInstructorRepository } from "../../../../infrastructure/cohort/cohort-instructor.repository"
import { GetCohortInstructorsQuery } from "./get-cohort-instructors.query"

@QueryHandler(GetCohortInstructorsQuery)
export class GetCohortInstructorsHandler implements IQueryHandler<GetCohortInstructorsQuery> {
  constructor(
    @Inject(Repositories.COHORT_INSTRUCTOR)
    private readonly cohortInstructorRepository: CohortInstructorRepository,
  ) {}

  async execute(query: GetCohortInstructorsQuery) {
    return Effect.runPromise(
      this.cohortInstructorRepository.findAllByCohort(query.cohortId),
    )
  }
}
