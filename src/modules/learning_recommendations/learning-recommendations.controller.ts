import { Controller, Get, Param, Req, UseGuards } from "@nestjs/common"
import { ConfirmedGuard } from "src/guards/confirmed.guard"
import { RoleGuard } from "src/guards/role.guard"

import { LearningRecommendationsService } from "./learning-recommendations.service"

@Controller("learning-recommendations")
@UseGuards(new ConfirmedGuard())
export class LearningRecommendationsController {
  constructor(private readonly service: LearningRecommendationsService) {}

  @Get("me")
  @UseGuards(RoleGuard("student"))
  async getMine(@Req() req: any) {
    return this.service.listForStudent(this.getUserId(req))
  }

  @Get("students/:studentId")
  @UseGuards(RoleGuard("instructor"))
  async getForInstructor(@Param("studentId") studentId: string, @Req() req: any) {
    return this.service.listForInstructorStudent(this.getUserId(req), studentId)
  }

  private getUserId(req: any) {
    return req.raw?.jwtPayload?.userId ?? req.jwtPayload?.userId ?? req.body?.userId
  }
}
