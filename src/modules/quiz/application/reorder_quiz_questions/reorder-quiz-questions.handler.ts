import { Inject } from "@nestjs/common"
import { CommandHandler, ICommandHandler } from "@nestjs/cqrs"
import { Effect } from "effect"
import { Repositories } from "src/utils/constants"

import type { QuizRepository } from "../../../../infrastructure/quiz/quiz.repository"
import { ReorderQuizQuestionsCommand } from "./reorder-quiz-questions.command"

@CommandHandler(ReorderQuizQuestionsCommand)
export class ReorderQuizQuestionsHandler
  implements ICommandHandler<ReorderQuizQuestionsCommand>
{
  constructor(
    @Inject(Repositories.QUIZ)
    private readonly quizRepository: QuizRepository,
  ) {}

  async execute(command: ReorderQuizQuestionsCommand) {
    const self = this
    return Effect.gen(function* (_) {
      yield* _(
        self.quizRepository.reorderQuestions(
          command.lessonId,
          command.questionIds,
        ),
      )
      return { ok: true }
    })
  }
}
