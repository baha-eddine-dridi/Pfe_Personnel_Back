import { Controller, Get, Param, UseGuards } from "@nestjs/common"
import { QueryBus } from "@nestjs/cqrs"
import { RoleGuard } from "src/guards/role.guard"

import { GetSubscriptionByIdQuery } from "./get-subscription-by-id.query"
import { GetSubscriptionsByUserQuery } from "./get-subscriptions-by-user.query"

@Controller("course-subscriptions")
@UseGuards(RoleGuard("admin", "student"))
export class GetSubscriptionsController {
  constructor(private readonly queryBus: QueryBus) {}

  @Get(":subscriptionId")
  async getSubscriptionById(@Param("subscriptionId") subscriptionId: string) {
    return this.queryBus.execute(new GetSubscriptionByIdQuery(subscriptionId))
  }

  @Get("user/:userId")
  async getSubscriptionsByUser(@Param("userId") userId: string) {
    return this.queryBus.execute(new GetSubscriptionsByUserQuery(userId))
  }
}
