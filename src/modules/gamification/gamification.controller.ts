import { Controller, Get, Req, UseGuards } from "@nestjs/common"

import { ConfirmedGuard } from "../../guards/confirmed.guard"
import { RoleGuard } from "../../guards/role.guard"
import { GamificationService } from "./gamification.service"

@Controller("gamification")
@UseGuards(new ConfirmedGuard())
export class GamificationController {
  constructor(private readonly service: GamificationService) {}

  @Get("me")
  @UseGuards(RoleGuard("student"))
  async getMine(@Req() req: any) {
    const jwtPayload = req.raw?.jwtPayload ?? req.jwtPayload ?? req.body
    return this.service.getStudentOverview(String(jwtPayload?.userId ?? ""))
  }
}
