import { Effect, ParseResult, Schema } from "effect"

import { QuizAnswerDetailsValidationError } from "./errors/quiz-answer-details-validation"

export type QuizAnswerCreateInput = {
  answer: string
  answeredAt?: Date
  cohortId: string
  courseId: string
  createdAt?: Date
  id: string
  isCorrect: boolean
  lessonId: string
  questionId: string
  studentId: string
  updatedAt?: Date
}

export type QuizAnswerFactoryResult = Effect.Effect<
  QuizAnswer,
  QuizAnswerDetailsValidationError,
  never
>

export type QuizAnswerProps = {
  answer: string
  answeredAt: Date
  cohortId: string
  courseId: string
  createdAt: Date
  id: string
  isCorrect: boolean
  lessonId: string
  questionId: string
  studentId: string
  updatedAt: Date
}

const QuizAnswerCreateSchema = Schema.Struct({
  answer: Schema.NonEmptyString,
  answeredAt: Schema.optional(Schema.DateFromSelf),
  cohortId: Schema.NonEmptyString,
  courseId: Schema.NonEmptyString,
  createdAt: Schema.optional(Schema.DateFromSelf),
  id: Schema.NonEmptyString,
  isCorrect: Schema.Boolean,
  lessonId: Schema.NonEmptyString,
  questionId: Schema.NonEmptyString,
  studentId: Schema.NonEmptyString,
  updatedAt: Schema.optional(Schema.DateFromSelf),
})

export class QuizAnswer {
  private constructor(private readonly props: QuizAnswerProps) {}

  // QuizAnswer is immutable once submitted — no mutation methods
  static create(input: QuizAnswerCreateInput): QuizAnswerFactoryResult {
    const decode = Schema.decode(QuizAnswerCreateSchema, { errors: "all" })

    return Effect.mapError(
      Effect.map(decode(input), (validated) => {
        const now = new Date()

        return new QuizAnswer({
          answer: validated.answer.trim(),
          answeredAt: validated.answeredAt ?? now,
          cohortId: validated.cohortId.trim(),
          courseId: validated.courseId.trim(),
          createdAt: validated.createdAt ?? now,
          id: validated.id.trim(),
          isCorrect: validated.isCorrect,
          lessonId: validated.lessonId.trim(),
          questionId: validated.questionId.trim(),
          studentId: validated.studentId.trim(),
          updatedAt: validated.updatedAt ?? now,
        })
      }),
      (parseError) =>
        new QuizAnswerDetailsValidationError({
          failures: Object.fromEntries(
            ParseResult.ArrayFormatter.formatErrorSync(parseError).map(
              (issue) => [issue.path.join("."), issue.message],
            ),
          ),
        }),
    )
  }

  toPrimitives() {
    return {
      answer: this.props.answer,
      answeredAt: this.props.answeredAt,
      cohortId: this.props.cohortId,
      courseId: this.props.courseId,
      createdAt: this.props.createdAt,
      id: this.props.id,
      isCorrect: this.props.isCorrect,
      lessonId: this.props.lessonId,
      questionId: this.props.questionId,
      studentId: this.props.studentId,
      updatedAt: this.props.updatedAt,
    }
  }
}
