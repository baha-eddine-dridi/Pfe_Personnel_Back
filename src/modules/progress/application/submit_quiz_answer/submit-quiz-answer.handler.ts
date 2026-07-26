import { Inject } from "@nestjs/common"
import { CommandHandler, ICommandHandler } from "@nestjs/cqrs"
import { randomUUID } from "crypto"
import { Effect } from "effect"
import { Repositories } from "src/utils/constants"

import { LessonNotFoundError } from "../../../../domain/lesson/errors/lesson-not-found"
import { LessonNotStartedError } from "../../../../domain/lesson_progress/errors/lesson-not-started"
import { QuizQuestionNotFoundError } from "../../../../domain/quiz/errors/quiz-question-not-found"
import { QuizAnswer } from "../../../../domain/quiz_answer/quiz-answer"
import type { ProgressRepository } from "../../../../infrastructure/progress/progress.repository"
import type { QuizRepository } from "../../../../infrastructure/quiz/quiz.repository"
import { SubmitQuizAnswerCommand } from "./submit-quiz-answer.command"

@CommandHandler(SubmitQuizAnswerCommand)
export class SubmitQuizAnswerHandler implements ICommandHandler<SubmitQuizAnswerCommand> {
  constructor(
    @Inject(Repositories.PROGRESS)
    private readonly progressRepository: ProgressRepository,
    @Inject(Repositories.QUIZ)
    private readonly quizRepository: QuizRepository,
  ) {}

  async execute(command: SubmitQuizAnswerCommand) {
    const self = this

    return Effect.gen(function* (_) {
      // Fetch lesson details from DB (totalQuestions is authoritative)
      const lessonDetails = yield* _(
        self.progressRepository.getLessonDetails(command.lessonId),
      )
      if (!lessonDetails) {
        return yield* _(
          Effect.fail(new LessonNotFoundError({ lessonId: command.lessonId })),
        )
      }

      const progress = yield* _(
        self.progressRepository.findLessonProgress(
          command.studentId,
          command.lessonId,
        ),
      )

      if (!progress) {
        return yield* _(
          Effect.fail(
            new LessonNotStartedError({
              lessonId: command.lessonId,
              studentId: command.studentId,
            }),
          ),
        )
      }

      // Fetch quiz question to compute isCorrect server-side
      const question = yield* _(
        self.quizRepository.findQuestionById(command.questionId),
      )

      if (!question) {
        return yield* _(
          Effect.fail(
            new QuizQuestionNotFoundError({
              quizQuestionId: command.questionId,
            }),
          ),
        )
      }

      // Compute isCorrect server-side
      const questionData = question.toPrimitives()
      const isCorrect = question.validateAnswer(command.answer)

      // Store the selected option index as string
      const selectedOptionIndex = questionData.options.indexOf(command.answer)
      const answerToStore = String(
        selectedOptionIndex >= 0 ? selectedOptionIndex : 0,
      )

      // Save quiz answer for persistence (upsert — idempotent)
      const progressPrimitives = progress.toPrimitives()
      const quizAnswer = yield* _(
        QuizAnswer.create({
          answer: answerToStore,
          cohortId: progressPrimitives.cohortId,
          courseId: progressPrimitives.courseId,
          id: randomUUID(),
          isCorrect,
          lessonId: command.lessonId,
          questionId: command.questionId,
          studentId: command.studentId,
        }),
      )
      yield* _(self.quizRepository.saveAnswer(quizAnswer))

      // Update progress — skip gracefully if already fully completed
      const updateResult = yield* _(
        Effect.either(
          progress.completeQuestion({
            gainedScore: isCorrect ? 1 : 0,
            questionsCount: lessonDetails.questionsCount,
          }),
        ),
      )

      if (updateResult._tag === "Right") {
        yield* _(self.progressRepository.save(updateResult.right))
      }
      // If Left (AllQuestionsCompleted or LessonAlreadyCompleted), just skip — answer is still saved

      return {
        isCorrect,
        questionId: command.questionId,
      }
    })
  }
}
