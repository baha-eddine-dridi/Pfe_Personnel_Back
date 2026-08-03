import {
  Body,
  Controller,
  Get,
  Post,
  Req,
  UnauthorizedException,
  UseGuards,
} from "@nestjs/common"
import { Types } from "mongoose"

import { ConfirmedGuard } from "../../guards/confirmed.guard"
import type { AuthenticatedRequest } from "../../middleware/jwt.middleware"
import { WellbeingService } from "./wellbeing.service"

type SubmitWellbeingBody = {
  responses?: Record<string, unknown>
}

type RequestWithJwtPayload = {
  raw?: { jwtPayload?: { userId?: string } }
} & AuthenticatedRequest

@Controller("wellbeing/me")
@UseGuards(new ConfirmedGuard())
export class WellbeingController {
  constructor(private readonly wellbeingService: WellbeingService) {}

  @Get("assessments")
  async listMine(@Req() req: AuthenticatedRequest) {
    return this.wellbeingService.listMine(this.getUserId(req))
  }

  @Get("status")
  async status(@Req() req: AuthenticatedRequest) {
    return this.wellbeingService.getStatus(this.getUserId(req))
  }

  @Post("assessments")
  async submit(
    @Body() body: SubmitWellbeingBody,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.wellbeingService.submitMine(this.getUserId(req), body.responses ?? {})
  }

  private getUserId(req: AuthenticatedRequest): string {
    const request = req as RequestWithJwtPayload
    const jwtPayload =
      request.raw?.jwtPayload ?? request.jwtPayload ?? request.body
    const userId = jwtPayload?.userId

    if (!userId || !Types.ObjectId.isValid(userId)) {
      throw new UnauthorizedException("Authenticated user is missing")
    }

    return userId
  }
}
