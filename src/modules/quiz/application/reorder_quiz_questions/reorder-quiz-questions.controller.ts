import { Body, Controller, Param, Patch } from "@nestjs/common"
import { CommandBus } from "@nestjs/cqrs"
import { Effect, Exit } from "effect"
import { mapDomainError } from "src/common/map-domain-error"

import { ReorderQuizQuestionsCommand } from "./reorder-quiz-questions.command"

type ReorderQuizQuestionsBody = {
  questionIds: string[]
}

@Controller("lessons")
export class ReorderQuizQuestionsController {
  constructor(private readonly commandBus: CommandBus) {}

  @Patch(":lessonId/quiz-questions/reorder")
  async handle(
    @Param("lessonId") lessonId: string,
    @Body() body: ReorderQuizQuestionsBody,
  ) {
    const command = new ReorderQuizQuestionsCommand(
      lessonId,
      Array.isArray(body.questionIds) ? body.questionIds : [],
    )
    const effect = await this.commandBus.execute(command)
    const exit = await Effect.runPromiseExit(effect)

    if (Exit.isSuccess(exit)) return exit.value
    throw mapDomainError(exit.cause, "reorderQuizQuestions")
  }
}
