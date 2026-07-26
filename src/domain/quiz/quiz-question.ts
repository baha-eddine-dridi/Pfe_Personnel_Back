import { Effect, ParseResult, Schema } from "effect"

import { AggregateRoot } from "../../shared/domain/aggregate-root"
import { QuizQuestionDetailsValidationError } from "./errors/quiz-question-details-validation"
import {
  QuizQuestionAddedEvent,
  QuizQuestionUpdatedEvent,
} from "./events/quiz.events"

export type QuizQuestionCreateInput = {
  createdAt?: Date
  id: string
  idealOptions: readonly number[]
  lessonId: string
  options: readonly string[]
  question: string
  score: number
  updatedAt?: Date
}

export type QuizQuestionFactoryResult = Effect.Effect<
  QuizQuestion,
  QuizQuestionDetailsValidationError,
  never
>

type QuizQuestionProps = {
  createdAt: Date
  id: string
  idealOptions: readonly number[]
  lessonId: string
  options: readonly string[]
  question: string
  score: number
  updatedAt: Date
}

const QuizQuestionCreateSchema = Schema.Struct({
  createdAt: Schema.optional(Schema.DateFromSelf),
  id: Schema.NonEmptyString,
  idealOptions: Schema.Array(Schema.Number),
  lessonId: Schema.NonEmptyString,
  options: Schema.Array(Schema.String),
  question: Schema.NonEmptyString,
  score: Schema.Number,
  updatedAt: Schema.optional(Schema.DateFromSelf),
})

export class QuizQuestion extends AggregateRoot {
  private constructor(private readonly props: QuizQuestionProps) {
    super(props.id)
  }

  static create(input: QuizQuestionCreateInput): QuizQuestionFactoryResult {
    const decode = Schema.decode(QuizQuestionCreateSchema, { errors: "all" })

    return Effect.mapError(
      Effect.map(decode(input), (validated) => {
        const now = new Date()

        return new QuizQuestion({
          createdAt: validated.createdAt ?? now,
          id: validated.id.trim(),
          idealOptions: validated.idealOptions,
          lessonId: validated.lessonId.trim(),
          options: validated.options,
          question: validated.question.trim(),
          score: validated.score,
          updatedAt: validated.updatedAt ?? now,
        })
      }),
      (parseError) =>
        new QuizQuestionDetailsValidationError({
          failures: Object.fromEntries(
            ParseResult.ArrayFormatter.formatErrorSync(parseError).map(
              (issue) => [issue.path.join("."), issue.message],
            ),
          ),
        }),
    )
  }

  markAsCreated(): QuizQuestion {
    this.collectEvent(
      new QuizQuestionAddedEvent(this.props.lessonId, this.props.id),
    )
    return this
  }

  toPrimitives() {
    return {
      createdAt: this.props.createdAt,
      id: this.props.id,
      idealOptions: this.props.idealOptions,
      lessonId: this.props.lessonId,
      options: this.props.options,
      question: this.props.question,
      score: this.props.score,
      updatedAt: this.props.updatedAt,
    }
  }

  update(fields: {
    idealOptions?: number[]
    options?: string[]
    question?: string
    score?: number
  }): QuizQuestion {
    const updated = new QuizQuestion({
      ...this.props,
      idealOptions: fields.idealOptions ?? this.props.idealOptions,
      options: fields.options ?? this.props.options,
      question: fields.question ?? this.props.question,
      score: fields.score ?? this.props.score,
      updatedAt: new Date(),
    })
    updated.collectEvent(
      new QuizQuestionUpdatedEvent(this.props.lessonId, this.props.id),
    )
    return updated
  }

  /**
   * Validates a student's answer against the correct answer.
   * For choice questions, `answer` is the option text the student selected.
   */
  validateAnswer(answer: string): boolean {
    const selectedIndex = this.props.options.indexOf(answer)
    return selectedIndex >= 0 && this.props.idealOptions.includes(selectedIndex)
  }
}
