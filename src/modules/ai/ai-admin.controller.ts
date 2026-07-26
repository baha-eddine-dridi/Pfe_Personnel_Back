import { Controller, Get, Param, Query, UseGuards } from "@nestjs/common"

import { ConfirmedGuard } from "../../guards/confirmed.guard"
import { RoleGuard } from "../../guards/role.guard"
import { AiAdminMonitoringService } from "./ai-admin-monitoring.service"

@Controller("ai/admin")
@UseGuards(new ConfirmedGuard(), RoleGuard("admin"))
export class AiAdminController {
  constructor(
    private readonly aiAdminMonitoringService: AiAdminMonitoringService,
  ) {}

  @Get("credit-transactions")
  async getCreditTransactions(@Query("limit") limit?: string) {
    return {
      items: await this.aiAdminMonitoringService.getCreditTransactions(
        Number(limit ?? 50),
      ),
    }
  }

  @Get("usage")
  async getGlobalUsage() {
    return this.aiAdminMonitoringService.getGlobalUsage()
  }

  @Get("users/:userId/usage")
  async getUserUsage(@Param("userId") userId: string) {
    return this.aiAdminMonitoringService.getUserUsage(userId)
  }
}
