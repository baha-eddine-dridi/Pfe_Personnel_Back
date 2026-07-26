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

import { LinkLessonCommand } from "./link-lesson.command"

type LinkLessonBody = {
  nextLessonId?: string
  previousLessonId?: string
}

@Controller("lessons")
@UseGuards(RoleGuard("admin"))
export class LinkLessonController {
  constructor(private readonly commandBus: CommandBus) {}

  @HttpCode(HttpStatus.NO_CONTENT)
  @Post(":lessonId/link-actions")
  async handle(
    @Param("lessonId") lessonId: string,
    @Body() body: LinkLessonBody,
  ) {
    const command = new LinkLessonCommand(
      lessonId,
      body.nextLessonId,
      body.previousLessonId,
    )
    const result = await this.commandBus.execute(command)
    const exit = await Effect.runPromiseExit(result)

    if (Exit.isSuccess(exit)) return

    throw mapDomainError(exit.cause, "linkLesson")
  }
}
