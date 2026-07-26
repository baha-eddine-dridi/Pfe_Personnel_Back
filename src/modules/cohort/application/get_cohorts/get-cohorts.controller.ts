import { Controller, Get, Param, UseGuards } from "@nestjs/common"
import { QueryBus } from "@nestjs/cqrs"
import { RoleGuard } from "src/guards/role.guard"

import { GetAllCohortsQuery } from "./get-all-cohorts.query"
import { GetCohortByIdQuery } from "./get-cohort-by-id.query"
import { GetCohortEnrollmentsQuery } from "./get-cohort-enrollments.query"

@Controller("cohorts")
@UseGuards(RoleGuard("admin"))
export class GetCohortsController {
  constructor(private readonly queryBus: QueryBus) {}

  @Get()
  async getAllCohorts() {
    return this.queryBus.execute(new GetAllCohortsQuery())
  }

  @Get(":cohortId")
  async getCohortById(@Param("cohortId") cohortId: string) {
    return this.queryBus.execute(new GetCohortByIdQuery(cohortId))
  }

  @Get(":cohortId/enrollments")
  async getCohortEnrollments(@Param("cohortId") cohortId: string) {
    return this.queryBus.execute(new GetCohortEnrollmentsQuery(cohortId))
  }
}
