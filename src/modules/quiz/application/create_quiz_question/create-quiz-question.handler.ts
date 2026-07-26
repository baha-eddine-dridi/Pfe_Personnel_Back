import { Inject } from "@nestjs/common"
import { CommandHandler, ICommandHandler } from "@nestjs/cqrs"
import { Effect } from "effect"
import { Types } from "mongoose"
import { Repositories } from "src/utils/constants"

import { LessonNotFoundError } from "../../../../domain/lesson/errors/lesson-not-found"
import { QuizQuestion } from "../../../../domain/quiz/quiz-question"
import type { CourseRepository } from "../../../../infrastructure/course/course.repository"
import type { QuizRepository } from "../../../../infrastructure/quiz/quiz.repository"
import { CreateQuizQuestionCommand } from "./create-quiz-question.command"

@CommandHandler(CreateQuizQuestionCommand)
export class CreateQuizQuestionHandler implements ICommandHandler<CreateQuizQuestionCommand> {
  constructor(
    @Inject(Repositories.COURSE)
    private readonly courseRepository: CourseRepository,
    @Inject(Repositories.QUIZ)
    private readonly quizRepository: QuizRepository,
  ) {}

  async execute(command: CreateQuizQuestionCommand) {
    const self = this

    return Effect.gen(function* (_) {
      const lesson = yield* _(
        self.courseRepository.findLessonById(command.lessonId),
      )

      if (!lesson) {
        return yield* _(
          Effect.fail(new LessonNotFoundError({ lessonId: command.lessonId })),
        )
      }

      const questionId = new Types.ObjectId().toString()
      const question = yield* _(
        QuizQuestion.create({
          id: questionId,
          idealOptions: command.idealOptions,
          lessonId: command.lessonId,
          options: command.options,
          question: command.question,
          score: command.score,
        }),
      )

      yield* _(self.quizRepository.saveQuestion(question.markAsCreated()))

      // Update lesson quiz stats
      const updatedLesson = lesson.addQuizQuestion(command.score)
      yield* _(self.courseRepository.saveLesson(updatedLesson))

      return {
        lessonId: command.lessonId,
        question: command.question,
        quizQuestionId: questionId,
      }
    })
  }
}
