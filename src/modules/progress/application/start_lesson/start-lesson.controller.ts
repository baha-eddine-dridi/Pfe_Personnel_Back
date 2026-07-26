import {
  Body,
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

import { StartLessonCommand } from "./start-lesson.command"

type StartLessonBody = {
  cohortId: string
  courseId: string
}

@Controller("lessons")
@UseGuards(new ConfirmedGuard())
@UseGuards(RoleGuard("student"))
export class StartLessonController {
  constructor(private readonly commandBus: CommandBus) {}

  @HttpCode(HttpStatus.CREATED)
  @Post(":lessonId/start-actions")
  async handle(
    @Param("lessonId") lessonId: string,
    @Body() body: StartLessonBody,
    @Req() req: any,
  ) {
    const jwtPayload = req.raw?.jwtPayload ?? req.jwtPayload ?? req.body
    const userId: string = jwtPayload?.userId

    const command = new StartLessonCommand(
      userId,
      lessonId,
      body.cohortId,
      body.courseId,
    )
    const result = await this.commandBus.execute(command)
    const exit = await Effect.runPromiseExit(result)

    if (Exit.isSuccess(exit)) return exit.value

    throw mapDomainError(exit.cause, "startLesson")
  }
}
