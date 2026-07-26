import { Controller, Get, Query, UseGuards } from "@nestjs/common"
import { QueryBus } from "@nestjs/cqrs"
import { RoleGuard } from "src/guards/role.guard"

import { GetWaitlistQuery } from "./get-waitlist.query"

@Controller("waitlist")
@UseGuards(RoleGuard("admin", "student"))
export class GetWaitlistController {
  constructor(private readonly queryBus: QueryBus) {}

  /**
   * GET /waitlist?courseId=xxx
   * GET /waitlist?studentId=xxx
   * GET /waitlist  (all entries)
   */
  @Get()
  async handle(
    @Query("courseId") courseId?: string,
    @Query("studentId") studentId?: string,
  ) {
    return this.queryBus.execute(new GetWaitlistQuery(courseId, studentId))
  }
}
