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

import { DeleteQuizQuestionCommand } from "./delete-quiz-question.command"

@Controller("quiz-questions")
@UseGuards(RoleGuard("admin"))
export class DeleteQuizQuestionController {
  constructor(private readonly commandBus: CommandBus) {}

  @Delete(":quizQuestionId")
  @HttpCode(HttpStatus.NO_CONTENT)
  async handle(@Param("quizQuestionId") quizQuestionId: string) {
    const command = new DeleteQuizQuestionCommand(quizQuestionId)
    const result = await this.commandBus.execute(command)
    const exit = await Effect.runPromiseExit(result)

    if (Exit.isSuccess(exit)) return

    throw mapDomainError(exit.cause, "deleteQuizQuestion")
  }
}
