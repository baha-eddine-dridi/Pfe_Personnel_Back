import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  UseGuards,
} from "@nestjs/common"
import { CommandBus } from "@nestjs/cqrs"
import { Effect, Exit } from "effect"
import { mapDomainError } from "src/common/map-domain-error"
import { RoleGuard } from "src/guards/role.guard"

import { ChangeLessonPositionCommand } from "./change-lesson-position.command"

type ChangeLessonPositionBody = {
  targetIndex: number
}

@Controller("lessons")
@UseGuards(RoleGuard("admin"))
export class ChangeLessonPositionController {
  constructor(private readonly commandBus: CommandBus) {}

  @HttpCode(HttpStatus.NO_CONTENT)
  @Post(":lessonId/position-changes")
  async handle(
    @Param("lessonId") lessonId: string,
    @Body() body: ChangeLessonPositionBody,
  ) {
    const command = new ChangeLessonPositionCommand(lessonId, body.targetIndex)
    const result = await this.commandBus.execute(command)
    const exit = await Effect.runPromiseExit(result)

    if (Exit.isSuccess(exit)) return

    throw mapDomainError(exit.cause, "changeLessonPosition")
  }
}
