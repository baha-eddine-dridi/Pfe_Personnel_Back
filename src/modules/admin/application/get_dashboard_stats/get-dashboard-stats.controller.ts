import { Controller, Get, UseGuards } from "@nestjs/common"
import { QueryBus } from "@nestjs/cqrs"
import { ConfirmedGuard } from "src/guards/confirmed.guard"
import { RoleGuard } from "src/guards/role.guard"

import { GetDashboardStatsQuery } from "./get-dashboard-stats.query"

@Controller("admin")
@UseGuards(new ConfirmedGuard())
@UseGuards(RoleGuard("admin"))
export class AdminDashboardStatsController {
  constructor(private readonly queryBus: QueryBus) {}

  @Get("dashboard/stats")
  async getDashboardStats() {
    return this.queryBus.execute(new GetDashboardStatsQuery())
  }
}
