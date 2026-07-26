import { Controller, Get, Param, Req, UseGuards } from "@nestjs/common"
import { QueryBus } from "@nestjs/cqrs"
import { RoleGuard } from "src/guards/role.guard"

import { GetAffectedCohortInstructorQuery } from "./get-affected-cohort-instructor.query"
import { ListAffectedCohortEnrollmentsQuery } from "./list-affected-cohort-enrollments.query"
import { ListAffectedCohortInstructorsQuery } from "./list-affected-cohort-instructors.query"
import { ListAffectedCohortsQuery } from "./list-affected-cohorts.query"

@Controller("instructors/me/cohorts")
@UseGuards(RoleGuard("instructor"))
export class InstructorCohortViewController {
  constructor(private readonly queryBus: QueryBus) {}

  @Get(":cohortId/instructors/:userId")
  async getAffectedCohortInstructor(
    @Param("cohortId") cohortId: string,
    @Param("userId") userId: string,
    @Req() req: any,
  ) {
    const jwtPayload = req.raw?.jwtPayload ?? req.jwtPayload ?? req.body
    const currentUserId: string = jwtPayload?.userId
    return this.queryBus.execute(
      new GetAffectedCohortInstructorQuery(currentUserId, cohortId, userId),
    )
  }

  @Get(":cohortId/enrollments")
  async listAffectedCohortEnrollments(
    @Param("cohortId") cohortId: string,
    @Req() req: any,
  ) {
    const jwtPayload = req.raw?.jwtPayload ?? req.jwtPayload ?? req.body
    const userId: string = jwtPayload?.userId
    return this.queryBus.execute(
      new ListAffectedCohortEnrollmentsQuery(userId, cohortId),
    )
  }

  @Get(":cohortId/instructors")
  async listAffectedCohortInstructors(
    @Param("cohortId") cohortId: string,
    @Req() req: any,
  ) {
    const jwtPayload = req.raw?.jwtPayload ?? req.jwtPayload ?? req.body
    const userId: string = jwtPayload?.userId
    return this.queryBus.execute(
      new ListAffectedCohortInstructorsQuery(userId, cohortId),
    )
  }

  @Get()
  async listAffectedCohorts(@Req() req: any) {
    const jwtPayload = req.raw?.jwtPayload ?? req.jwtPayload ?? req.body
    const userId: string = jwtPayload?.userId
    return this.queryBus.execute(new ListAffectedCohortsQuery(userId))
  }
}
