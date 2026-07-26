import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  UseGuards,
} from "@nestjs/common"
import { CommandBus } from "@nestjs/cqrs"
import { Effect, Exit } from "effect"
import { mapDomainError } from "src/common/map-domain-error"
import { RoleGuard } from "src/guards/role.guard"

import { UpdateLessonCommand } from "./update-lesson.command"

type UpdateLessonBody = {
  contentURL?: string
  title?: string
}

@Controller("lessons")
@UseGuards(RoleGuard("admin"))
export class UpdateLessonController {
  constructor(private readonly commandBus: CommandBus) {}

  @HttpCode(HttpStatus.NO_CONTENT)
  @Patch(":lessonId")
  async handle(
    @Param("lessonId") lessonId: string,
    @Body() body: UpdateLessonBody,
  ) {
    const command = new UpdateLessonCommand(
      lessonId,
      body.title,
      body.contentURL,
    )
    const result = await this.commandBus.execute(command)
    const exit = await Effect.runPromiseExit(result)

    if (Exit.isSuccess(exit)) return

    throw mapDomainError(exit.cause, "updateLesson")
  }
}
