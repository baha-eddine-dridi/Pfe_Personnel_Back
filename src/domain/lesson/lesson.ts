import { Effect, ParseResult, Schema } from "effect"

import { LessonDetailsValidationError } from "./errors/lesson-details-validation"

export type LessonCreateInput = {
  content?: string
  contentType?: string
  contentURL: string
  createdAt?: Date
  id: string
  moduleId: string
  nextLessonId?: string
  previousLessonId?: string
  questionsCount?: number
  quizScore?: number
  title: string
  updatedAt?: Date
}

export type LessonFactoryResult = Effect.Effect<
  Lesson,
  LessonDetailsValidationError,
  never
>

export type LessonProps = {
  content?: string
  contentType?: string
  contentURL: string
  createdAt: Date
  id: string
  moduleId: string
  nextLessonId?: string
  previousLessonId?: string
  questionsCount: number
  quizScore: number
  title: string
  updatedAt: Date
}

const LessonCreateSchema = Schema.Struct({
  content: Schema.optional(Schema.String),
  contentType: Schema.optional(Schema.String),
  contentURL: Schema.NonEmptyString,
  createdAt: Schema.optional(Schema.DateFromSelf),
  id: Schema.NonEmptyString,
  moduleId: Schema.NonEmptyString,
  nextLessonId: Schema.optional(Schema.String),
  previousLessonId: Schema.optional(Schema.String),
  questionsCount: Schema.optional(
    Schema.Number.pipe(Schema.greaterThanOrEqualTo(0)),
  ),
  quizScore: Schema.optional(
    Schema.Number.pipe(Schema.greaterThanOrEqualTo(0)),
  ),
  title: Schema.NonEmptyString,
  updatedAt: Schema.optional(Schema.DateFromSelf),
})

export class Lesson {
  private constructor(private readonly props: LessonProps) {}

  static create(input: LessonCreateInput): LessonFactoryResult {
    const decode = Schema.decode(LessonCreateSchema, { errors: "all" })

    return Effect.mapError(
      Effect.map(decode(input), (validated) => {
        const now = new Date()

        return new Lesson({
          content: validated.content,
          contentType: validated.contentType,
          contentURL: validated.contentURL.trim(),
          createdAt: validated.createdAt ?? now,
          id: validated.id.trim(),
          moduleId: validated.moduleId.trim(),
          nextLessonId: validated.nextLessonId,
          previousLessonId: validated.previousLessonId,
          questionsCount: validated.questionsCount ?? 0,
          quizScore: validated.quizScore ?? 0,
          title: validated.title.trim(),
          updatedAt: validated.updatedAt ?? now,
        })
      }),
      (parseError) =>
        new LessonDetailsValidationError({
          failures: Object.fromEntries(
            ParseResult.ArrayFormatter.formatErrorSync(parseError).map(
              (issue) => [issue.path.join("."), issue.message],
            ),
          ),
        }),
    )
  }

  addQuizQuestion(score: number): Lesson {
    return new Lesson({
      ...this.props,
      questionsCount: this.props.questionsCount + 1,
      quizScore: this.props.quizScore + score,
      updatedAt: new Date(),
    })
  }

  linkNext(nextLessonId: string | undefined): Lesson {
    return new Lesson({ ...this.props, nextLessonId, updatedAt: new Date() })
  }

  linkPrevious(previousLessonId: string | undefined): Lesson {
    return new Lesson({
      ...this.props,
      previousLessonId,
      updatedAt: new Date(),
    })
  }

  removeQuizQuestion(score: number): Lesson {
    return new Lesson({
      ...this.props,
      questionsCount: Math.max(0, this.props.questionsCount - 1),
      quizScore: Math.max(0, this.props.quizScore - score),
      updatedAt: new Date(),
    })
  }

  toPrimitives() {
    return {
      content: this.props.content,
      contentType: this.props.contentType,
      contentURL: this.props.contentURL,
      createdAt: this.props.createdAt,
      id: this.props.id,
      moduleId: this.props.moduleId,
      nextLessonId: this.props.nextLessonId,
      previousLessonId: this.props.previousLessonId,
      questionsCount: this.props.questionsCount,
      quizScore: this.props.quizScore,
      title: this.props.title,
      updatedAt: this.props.updatedAt,
    }
  }

  updateDetails(fields: { contentURL?: string; title?: string }): Lesson {
    return new Lesson({
      ...this.props,
      contentURL: fields.contentURL ?? this.props.contentURL,
      title: fields.title ?? this.props.title,
      updatedAt: new Date(),
    })
  }

  updateQuizQuestionScore(oldScore: number, newScore: number): Lesson {
    return new Lesson({
      ...this.props,
      quizScore: Math.max(0, this.props.quizScore - oldScore + newScore),
      updatedAt: new Date(),
    })
  }
}
