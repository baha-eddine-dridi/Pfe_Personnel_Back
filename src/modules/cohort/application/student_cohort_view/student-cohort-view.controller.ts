import { Controller, Get, Param, Req, UseGuards } from "@nestjs/common"
import { QueryBus } from "@nestjs/cqrs"
import { RoleGuard } from "src/guards/role.guard"

import { GetJoinedCohortQuery } from "./get-joined-cohort.query"
import { GetJoinedCohortInstructorQuery } from "./get-joined-cohort-instructor.query"
import { ListJoinedCohortEnrollmentsQuery } from "./list-joined-cohort-enrollments.query"
import { ListJoinedCohortInstructorsQuery } from "./list-joined-cohort-instructors.query"
import { ListJoinedCohortsQuery } from "./list-joined-cohorts.query"

@Controller("me/cohorts")
@UseGuards(RoleGuard("student"))
export class StudentCohortViewController {
  constructor(private readonly queryBus: QueryBus) {}

  @Get(":cohortId")
  async getJoinedCohort(@Param("cohortId") cohortId: string, @Req() req: any) {
    const jwtPayload = req.raw?.jwtPayload ?? req.jwtPayload ?? req.body
    const userId: string = jwtPayload?.userId
    return this.queryBus.execute(new GetJoinedCohortQuery(userId, cohortId))
  }

  @Get(":cohortId/instructors/:userId")
  async getJoinedCohortInstructor(
    @Param("cohortId") cohortId: string,
    @Param("userId") userId: string,
    @Req() req: any,
  ) {
    const jwtPayload = req.raw?.jwtPayload ?? req.jwtPayload ?? req.body
    const currentUserId: string = jwtPayload?.userId
    return this.queryBus.execute(
      new GetJoinedCohortInstructorQuery(currentUserId, cohortId, userId),
    )
  }

  @Get(":cohortId/enrollments")
  async listJoinedCohortEnrollments(
    @Param("cohortId") cohortId: string,
    @Req() req: any,
  ) {
    const jwtPayload = req.raw?.jwtPayload ?? req.jwtPayload ?? req.body
    const userId: string = jwtPayload?.userId
    return this.queryBus.execute(
      new ListJoinedCohortEnrollmentsQuery(userId, cohortId),
    )
  }

  @Get(":cohortId/instructors")
  async listJoinedCohortInstructors(
    @Param("cohortId") cohortId: string,
    @Req() req: any,
  ) {
    const jwtPayload = req.raw?.jwtPayload ?? req.jwtPayload ?? req.body
    const userId: string = jwtPayload?.userId
    return this.queryBus.execute(
      new ListJoinedCohortInstructorsQuery(userId, cohortId),
    )
  }

  @Get()
  async listJoinedCohorts(@Req() req: any) {
    const jwtPayload = req.raw?.jwtPayload ?? req.jwtPayload ?? req.body
    const userId: string = jwtPayload?.userId
    return this.queryBus.execute(new ListJoinedCohortsQuery(userId))
  }
}
