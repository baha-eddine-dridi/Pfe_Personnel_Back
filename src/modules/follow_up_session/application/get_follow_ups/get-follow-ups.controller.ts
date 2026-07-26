import { Controller, Get, Param, Query, UseGuards } from "@nestjs/common"
import { QueryBus } from "@nestjs/cqrs"
import { RoleGuard } from "src/guards/role.guard"

import { GetFollowUpByIdQuery } from "./get-follow-up-by-id.query"
import { ListFollowUpsByCohortQuery } from "./list-follow-ups-by-cohort.query"

@Controller()
@UseGuards(RoleGuard("admin", "instructor", "student"))
export class GetFollowUpsController {
  constructor(private readonly queryBus: QueryBus) {}

  @Get("follow-up-sessions/:sessionId")
  async getById(@Param("sessionId") sessionId: string) {
    return this.queryBus.execute(new GetFollowUpByIdQuery(sessionId))
  }

  @Get("cohorts/:cohortId/follow-up-sessions")
  async listByCohort(
    @Param("cohortId") cohortId: string,
    @Query("limit") limit?: string,
    @Query("offset") offset?: string,
  ) {
    return this.queryBus.execute(
      new ListFollowUpsByCohortQuery(
        cohortId,
        limit ? parseInt(limit, 10) : undefined,
        offset ? parseInt(offset, 10) : undefined,
      ),
    )
  }
}
