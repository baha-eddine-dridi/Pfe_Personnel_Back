import { Controller, Get, UseGuards } from "@nestjs/common"
import { QueryBus } from "@nestjs/cqrs"
import { RoleGuard } from "src/guards/role.guard"

import { GetAllInvitationsQuery } from "./get-all-invitations.query"

@Controller("user-invitations")
@UseGuards(RoleGuard("admin"))
export class GetInvitationsController {
  constructor(private readonly queryBus: QueryBus) {}

  @Get()
  async getInvitations() {
    return this.queryBus.execute(new GetAllInvitationsQuery())
  }
}
