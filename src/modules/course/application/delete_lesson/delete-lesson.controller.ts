import {
  Controller,
  Delete,
  HttpCode,
  HttpStatus,
  Param,
  UseGuards,
} from "@nestjs/common"
import { CommandBus } from "@nestjs/cqrs"
import { Effect, Exit } from "effect"
import { mapDomainError } from "src/common/map-domain-error"
import { RoleGuard } from "src/guards/role.guard"
import { ValidateMongoId } from "src/pipes/validate-mongo-id"

import { DeleteLessonCommand } from "./delete-lesson.command"

@Controller("lessons")
@UseGuards(RoleGuard("admin"))
export class DeleteLessonController {
  constructor(private readonly commandBus: CommandBus) {}

  @Delete(":lessonId")
  @HttpCode(HttpStatus.NO_CONTENT)
  async handle(@Param("lessonId", new ValidateMongoId()) lessonId: string) {
    const command = new DeleteLessonCommand(lessonId)
    const result = await this.commandBus.execute(command)
    const exit = await Effect.runPromiseExit(result)

    if (Exit.isSuccess(exit)) return

    throw mapDomainError(exit.cause, "deleteLesson")
  }
}
