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

import { AddLessonCommand } from "./add-lesson.command"

type AddLessonBody = {
  contentURL: string
  nextLessonId?: string
  previousLessonId?: string
  title: string
}

@Controller("modules")
@UseGuards(RoleGuard("admin"))
export class AddLessonController {
  constructor(private readonly commandBus: CommandBus) {}

  @HttpCode(HttpStatus.CREATED)
  @Post(":moduleId/lessons")
  async handle(
    @Param("moduleId") moduleId: string,
    @Body() body: AddLessonBody,
  ) {
    const command = new AddLessonCommand(
      moduleId,
      body.title,
      body.contentURL,
      body.nextLessonId,
      body.previousLessonId,
    )
    const result = await this.commandBus.execute(command)
    const exit = await Effect.runPromiseExit(result)

    if (Exit.isSuccess(exit)) return exit.value

    throw mapDomainError(exit.cause, "createLesson")
  }
}
