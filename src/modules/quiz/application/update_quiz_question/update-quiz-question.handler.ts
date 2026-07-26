import { Inject } from "@nestjs/common"
import { CommandHandler, ICommandHandler } from "@nestjs/cqrs"
import { Effect } from "effect"
import { Repositories } from "src/utils/constants"

import { QuizQuestionNotFoundError } from "../../../../domain/quiz/errors/quiz-question-not-found"
import type { CourseRepository } from "../../../../infrastructure/course/course.repository"
import type { QuizRepository } from "../../../../infrastructure/quiz/quiz.repository"
import { UpdateQuizQuestionCommand } from "./update-quiz-question.command"

@CommandHandler(UpdateQuizQuestionCommand)
export class UpdateQuizQuestionHandler implements ICommandHandler<UpdateQuizQuestionCommand> {
  constructor(
    @Inject(Repositories.QUIZ)
    private readonly quizRepository: QuizRepository,
    @Inject(Repositories.COURSE)
    private readonly courseRepository: CourseRepository,
  ) {}

  async execute(command: UpdateQuizQuestionCommand) {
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

      const oldPrimitives = question.toPrimitives()
      const oldScore = oldPrimitives.score

      const updated = question.update({
        idealOptions: command.idealOptions,
        options: command.options,
        question: command.question,
        score: command.score,
      })

      yield* _(self.quizRepository.saveQuestion(updated))

      // Sync lesson quizScore if score changed
      if (command.score !== undefined && command.score !== oldScore) {
        const lesson = yield* _(
          self.courseRepository.findLessonById(oldPrimitives.lessonId),
        )
        if (lesson) {
          const updatedLesson = lesson.updateQuizQuestionScore(
            oldScore,
            command.score,
          )
          yield* _(self.courseRepository.saveLesson(updatedLesson))
        }
      }
    })
  }
}
