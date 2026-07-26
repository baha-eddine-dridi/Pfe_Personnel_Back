import { Inject } from "@nestjs/common"
import { CommandHandler, ICommandHandler } from "@nestjs/cqrs"
import { Effect } from "effect"
import { Repositories } from "src/utils/constants"

import { QuizQuestionNotFoundError } from "../../../../domain/quiz/errors/quiz-question-not-found"
import type { CourseRepository } from "../../../../infrastructure/course/course.repository"
import type { QuizRepository } from "../../../../infrastructure/quiz/quiz.repository"
import { DeleteQuizQuestionCommand } from "./delete-quiz-question.command"

@CommandHandler(DeleteQuizQuestionCommand)
export class DeleteQuizQuestionHandler implements ICommandHandler<DeleteQuizQuestionCommand> {
  constructor(
    @Inject(Repositories.QUIZ)
    private readonly quizRepository: QuizRepository,
    @Inject(Repositories.COURSE)
    private readonly courseRepository: CourseRepository,
  ) {}

  async execute(command: DeleteQuizQuestionCommand) {
    const self = this

    return Effect.gen(function* (_) {
      const question = yield* _(
        self.quizRepository.findQuestionById(command.quizQuestionId),
      )

      if (!question) {
        return yield* _(
          Effect.fail(
            new QuizQuestionNotFoundError({
              quizQuestionId: command.quizQuestionId,
            }),
          ),
        )
      }

      // Update lesson quiz stats
      const questionPrimitives = question.toPrimitives()
      const lesson = yield* _(
        self.courseRepository.findLessonById(questionPrimitives.lessonId),
      )
      if (lesson) {
        const updatedLesson = lesson.removeQuizQuestion(
          questionPrimitives.score,
        )
        yield* _(self.courseRepository.saveLesson(updatedLesson))
      }

      yield* _(self.quizRepository.deleteQuestion(command.quizQuestionId))
    })
  }
}
