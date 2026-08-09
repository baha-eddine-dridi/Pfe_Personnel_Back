import { Body, Controller, Get, Header, Param, Post, Req, Res, UseGuards } from "@nestjs/common"
import type { FastifyReply } from "fastify"
import { RoleGuard } from "src/guards/role.guard"

import { CertificationService } from "./certification.service"

@Controller("certifications")
export class CertificationController {
  constructor(private readonly service: CertificationService) {}

  @Get("me")
  @UseGuards(RoleGuard("student"))
  async listMine(@Req() req: any) {
    const jwtPayload = req.raw?.jwtPayload ?? req.jwtPayload ?? req.body
    return this.service.listStudentCertificates(String(jwtPayload?.userId ?? ""))
  }

  @Get("me/courses/:courseId/status")
  @UseGuards(RoleGuard("student"))
  async getMyCourseStatus(@Param("courseId") courseId: string, @Req() req: any) {
    const jwtPayload = req.raw?.jwtPayload ?? req.jwtPayload ?? req.body
    return this.service.getStudentCourseStatus(String(jwtPayload?.userId ?? ""), courseId)
  }

  @Post("courses/:courseId/requests")
  @UseGuards(RoleGuard("student"))
  async requestCertificate(@Param("courseId") courseId: string, @Req() req: any) {
    const jwtPayload = req.raw?.jwtPayload ?? req.jwtPayload ?? req.body
    return this.service.requestCertificate(String(jwtPayload?.userId ?? ""), courseId)
  }

  @Get("instructor/students/:studentId")
  @UseGuards(RoleGuard("instructor"))
  async getInstructorStudentReviews(@Param("studentId") studentId: string, @Req() req: any) {
    const jwtPayload = req.raw?.jwtPayload ?? req.jwtPayload ?? req.body
    return this.service.getInstructorStudentReviews(String(jwtPayload?.userId ?? ""), studentId)
  }

  @Post("reviews/:reviewId/approve")
  @UseGuards(RoleGuard("instructor"))
  async approveReview(@Body() body: { note?: string }, @Param("reviewId") reviewId: string, @Req() req: any) {
    const jwtPayload = req.raw?.jwtPayload ?? req.jwtPayload ?? req.body
    return this.service.approveReview(String(jwtPayload?.userId ?? ""), reviewId, body?.note)
  }

  @Post("reviews/:reviewId/reject")
  @UseGuards(RoleGuard("instructor"))
  async rejectReview(@Body() body: { note?: string }, @Param("reviewId") reviewId: string, @Req() req: any) {
    const jwtPayload = req.raw?.jwtPayload ?? req.jwtPayload ?? req.body
    return this.service.rejectReview(String(jwtPayload?.userId ?? ""), reviewId, body?.note)
  }

  @Get(":reviewId/pdf")
  @Header("Content-Type", "application/pdf")
  async downloadPdf(@Param("reviewId") reviewId: string, @Req() req: any, @Res() reply: FastifyReply) {
    const jwtPayload = req.raw?.jwtPayload ?? req.jwtPayload ?? req.body
    const pdf = await this.service.generateCertificatePdf(String(jwtPayload?.userId ?? ""), String(jwtPayload?.role ?? ""), reviewId)
    reply.header("Content-Disposition", `attachment; filename="${pdf.filename}"`)
    return reply.send(pdf.buffer)
  }
}

