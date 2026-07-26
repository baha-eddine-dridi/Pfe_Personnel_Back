import {
  BadRequestException,
  Body,
  Controller,
  Post,
  Req,
  UnauthorizedException,
  UseGuards,
} from "@nestjs/common"
import { Types } from "mongoose"

import { ConfirmedGuard } from "../../guards/confirmed.guard"
import type { AuthenticatedRequest } from "../../middleware/jwt.middleware"
import { AiContextService } from "./ai-context.service"

type LessonContextBody = {
  lessonId?: string
}

type RequestWithJwtPayload = {
  raw?: { jwtPayload?: { userId?: string } }
} & AuthenticatedRequest

@Controller("internal/ai")
@UseGuards(new ConfirmedGuard())
export class AiController {
  constructor(private readonly aiContextService: AiContextService) {}

  @Post("context/lesson")
  async getInternalLessonContext(
    @Body() body: LessonContextBody,
    @Req() req: AuthenticatedRequest,
  ) {
    if (!body.lessonId || !Types.ObjectId.isValid(body.lessonId)) {
      throw new BadRequestException("lessonId must be a valid MongoDB id")
    }

    const userId = this.getUserId(req)
    return this.aiContextService.buildLessonContext(userId, body.lessonId)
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
