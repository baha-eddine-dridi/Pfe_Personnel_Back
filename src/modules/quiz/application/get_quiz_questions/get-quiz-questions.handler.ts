import { Inject } from "@nestjs/common"
import { IQueryHandler, QueryHandler } from "@nestjs/cqrs"
import { Effect } from "effect"
import { Repositories } from "src/utils/constants"

import { QuizQuestionNotFoundError } from "../../../../domain/quiz/errors/quiz-question-not-found"
import type { QuizRepository } from "../../../../infrastructure/quiz/quiz.repository"
import { GetQuizAnswersByLessonQuery } from "./get-quiz-answers-by-lesson.query"
import { GetQuizQuestionByIdQuery } from "./get-quiz-question-by-id.query"
import { GetQuizQuestionsByLessonQuery } from "./get-quiz-questions-by-lesson.query"

@QueryHandler(GetQuizQuestionsByLessonQuery)
export class GetQuizQuestionsByLessonHandler implements IQueryHandler<GetQuizQuestionsByLessonQuery> {
  constructor(
    @Inject(Repositories.QUIZ)
    private readonly quizRepository: QuizRepository,
  ) {}

  async execute(query: GetQuizQuestionsByLessonQuery) {
    const self = this
    return Effect.gen(function* (_) {
      const questions = yield* _(
        self.quizRepository.getQuestionsByLesson(query.lessonId),
      )
      return questions.map((q) => q.toPrimitives())
    })
  }
}

@QueryHandler(GetQuizQuestionByIdQuery)
export class GetQuizQuestionByIdHandler implements IQueryHandler<GetQuizQuestionByIdQuery> {
  constructor(
    @Inject(Repositories.QUIZ)
    private readonly quizRepository: QuizRepository,
  ) {}

  async execute(query: GetQuizQuestionByIdQuery) {
    const self = this
    return Effect.gen(function* (_) {
      const question = yield* _(
        self.quizRepository.findQuestionById(query.quizQuestionId),
      )
      if (!question) {
        return yield* _(
          Effect.fail(
            new QuizQuestionNotFoundError({
              quizQuestionId: query.quizQuestionId,
            }),
          ),
        )
      }
      return question.toPrimitives()
    })
  }
}

@QueryHandler(GetQuizAnswersByLessonQuery)
export class GetQuizAnswersByLessonHandler implements IQueryHandler<GetQuizAnswersByLessonQuery> {
  constructor(
    @Inject(Repositories.QUIZ)
    private readonly quizRepository: QuizRepository,
  ) {}

  async execute(query: GetQuizAnswersByLessonQuery) {
    const self = this
    return Effect.gen(function* (_) {
      const answers = yield* _(
        self.quizRepository.getAnswersByStudentAndLesson(
          query.studentId,
          query.lessonId,
        ),
      )
      return answers.map((a) => {
        const p = a.toPrimitives()
        return {
          answer: p.answer,
          isCorrect: p.isCorrect,
          questionId: p.questionId,
        }
      })
    })
  }
}
