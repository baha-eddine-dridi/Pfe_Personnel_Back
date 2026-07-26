import {
  Controller,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Req,
  UseGuards,
} from "@nestjs/common"
import { CommandBus } from "@nestjs/cqrs"
import { Effect, Exit } from "effect"
import { mapDomainError } from "src/common/map-domain-error"
import { ConfirmedGuard } from "src/guards/confirmed.guard"
import { RoleGuard } from "src/guards/role.guard"

import { CompleteLessonCommand } from "./complete-lesson.command"

@Controller("lessons")
@UseGuards(new ConfirmedGuard())
@UseGuards(RoleGuard("student"))
export class CompleteLessonController {
  constructor(private readonly commandBus: CommandBus) {}

  @HttpCode(HttpStatus.OK)
  @Post(":lessonId/completion-actions")
  async handle(@Param("lessonId") lessonId: string, @Req() req: any) {
    const jwtPayload = req.raw?.jwtPayload ?? req.jwtPayload ?? req.body
    const userId: string = jwtPayload?.userId
    const command = new CompleteLessonCommand(userId, lessonId)
    const result = await this.commandBus.execute(command)
    const exit = await Effect.runPromiseExit(result)

    if (Exit.isSuccess(exit)) return exit.value

    throw mapDomainError(exit.cause, "completeLesson")
  }
}
