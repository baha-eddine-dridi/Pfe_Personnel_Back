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

import { UpdateQuizQuestionCommand } from "./update-quiz-question.command"

type UpdateQuizQuestionBody = {
  idealOptions?: number[]
  options?: string[]
  question?: string
  score?: number
}

@Controller("quiz-questions")
@UseGuards(RoleGuard("admin"))
export class UpdateQuizQuestionController {
  constructor(private readonly commandBus: CommandBus) {}

  @HttpCode(HttpStatus.NO_CONTENT)
  @Patch(":quizQuestionId")
  async handle(
    @Param("quizQuestionId") quizQuestionId: string,
    @Body() body: UpdateQuizQuestionBody,
  ) {
    const command = new UpdateQuizQuestionCommand(
      quizQuestionId,
      body.question,
      body.options,
      body.idealOptions,
      body.score,
    )
    const result = await this.commandBus.execute(command)
    const exit = await Effect.runPromiseExit(result)

    if (Exit.isSuccess(exit)) return

    throw mapDomainError(exit.cause, "updateQuizQuestion")
  }
}
