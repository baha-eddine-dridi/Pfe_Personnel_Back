import { Controller, Get, Param, Req, UseGuards } from "@nestjs/common"
import { RoleGuard } from "src/guards/role.guard"

import { InstructorAnalyticsService } from "./instructor-analytics.service"

@Controller("instructors/me/students")
@UseGuards(RoleGuard("instructor"))
export class InstructorAnalyticsController {
  constructor(private readonly service: InstructorAnalyticsService) {}

  @Get()
  async listStudents(@Req() req: any) {
    const jwtPayload = req.raw?.jwtPayload ?? req.jwtPayload ?? req.body
    return this.service.listStudents(String(jwtPayload?.userId ?? ""))
  }

  @Get(":studentId")
  async getStudentDetail(@Param("studentId") studentId: string, @Req() req: any) {
    const jwtPayload = req.raw?.jwtPayload ?? req.jwtPayload ?? req.body
    return this.service.getStudentDetail(String(jwtPayload?.userId ?? ""), studentId)
  }
}
