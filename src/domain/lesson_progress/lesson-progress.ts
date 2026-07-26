import { Effect, ParseResult, Schema } from "effect"

import { AggregateRoot } from "../../shared/domain/aggregate-root"
import { AllQuestionsCompleted } from "./errors/all-questions-completed"
import { LessonAlreadyCompleted } from "./errors/lesson-already-completed"
import { LessonProgressDetailsValidationError } from "./errors/lesson-progress-details-validation"
import { QuestionsNotCompleted } from "./errors/questions-not-completed"
import { LessonCompletedEvent } from "./events/lesson-completed.event"
import { QuizCompletedEvent } from "./events/quiz-completed.event"

export type LessonProgressCreateInput = {
  cohortId: string
  completedAt?: Date
  completedQuestionsCount?: number
  courseId: string
  createdAt?: Date
  id: string
  lessonId: string
  score?: number
  startedAt?: Date
  status?: LessonProgressStatus
  studentId: string
  updatedAt?: Date
}

export type LessonProgressFactoryResult = Effect.Effect<
  LessonProgress,
  LessonProgressDetailsValidationError,
  never
>

export type LessonProgressProps = {
  cohortId: string
  completedAt?: Date
  completedQuestionsCount: number
  courseId: string
  createdAt: Date
  id: string
  lessonId: string
  score: number
  startedAt: Date
  status: LessonProgressStatus
  studentId: string
  updatedAt: Date
}

export type LessonProgressStatus = "completed" | "started"

const LessonProgressCreateSchema = Schema.Struct({
  cohortId: Schema.NonEmptyString,
  completedAt: Schema.optional(Schema.DateFromSelf),
  courseId: Schema.NonEmptyString,
  createdAt: Schema.optional(Schema.DateFromSelf),
  id: Schema.NonEmptyString,
  lessonId: Schema.NonEmptyString,
  startedAt: Schema.optional(Schema.DateFromSelf),
  status: Schema.optional(Schema.Literal("started", "completed")),
  studentId: Schema.NonEmptyString,
  updatedAt: Schema.optional(Schema.DateFromSelf),
})

export class LessonProgress extends AggregateRoot {
  private constructor(private readonly props: LessonProgressProps) {
    super(props.id)
  }

  static create(input: LessonProgressCreateInput): LessonProgressFactoryResult {
    const decode = Schema.decode(LessonProgressCreateSchema, {
      errors: "all",
    })

    return Effect.mapError(
      Effect.map(decode(input), (validated) => {
        const now = new Date()

        return new LessonProgress({
          cohortId: validated.cohortId.trim(),
          completedAt: validated.completedAt,
          completedQuestionsCount: input.completedQuestionsCount ?? 0,
          courseId: validated.courseId.trim(),
          createdAt: validated.createdAt ?? now,
          id: validated.id.trim(),
          lessonId: validated.lessonId.trim(),
          score: input.score ?? 0,
          startedAt: validated.startedAt ?? now,
          status: validated.status ?? "started",
          studentId: validated.studentId.trim(),
          updatedAt: validated.updatedAt ?? now,
        })
      }),
      (parseError) =>
        new LessonProgressDetailsValidationError({
          failures: Object.fromEntries(
            ParseResult.ArrayFormatter.formatErrorSync(parseError).map(
              (issue) => [issue.path.join("."), issue.message],
            ),
          ),
        }),
    )
  }

  complete(
    questionsCount: number,
  ): Effect.Effect<
    LessonProgress,
    LessonAlreadyCompleted | QuestionsNotCompleted,
    never
  > {
    const self = this
    return Effect.gen(function* (_) {
      if (self.isCompleted()) {
        return yield* _(Effect.fail(new LessonAlreadyCompleted()))
      }
      if (self.props.completedQuestionsCount !== questionsCount) {
        return yield* _(Effect.fail(new QuestionsNotCompleted()))
      }
      const now = new Date()
      const updated = new LessonProgress({
        ...self.props,
        completedAt: now,
        status: "completed",
        updatedAt: now,
      })
      updated.collectEvent(
        new LessonCompletedEvent(
          updated.props.cohortId,
          updated.props.courseId,
          updated.props.lessonId,
          updated.props.studentId,
        ),
      )
      return updated
    })
  }

  completeQuestion(input: {
    gainedScore: number
    questionsCount: number
  }): Effect.Effect<
    LessonProgress,
    AllQuestionsCompleted | LessonAlreadyCompleted,
    never
  > {
    const self = this
    return Effect.gen(function* (_) {
      if (self.isCompleted()) {
        return yield* _(Effect.fail(new LessonAlreadyCompleted()))
      }
      if (self.props.completedQuestionsCount >= input.questionsCount) {
        return yield* _(Effect.fail(new AllQuestionsCompleted()))
      }
      const updated = new LessonProgress({
        ...self.props,
        completedQuestionsCount: self.props.completedQuestionsCount + 1,
        score: self.props.score + input.gainedScore,
        updatedAt: new Date(),
      })
      if (updated.props.completedQuestionsCount === input.questionsCount) {
        updated.collectEvent(
          new QuizCompletedEvent(
            updated.props.cohortId,
            updated.props.courseId,
            updated.props.lessonId,
            updated.props.studentId,
            updated.props.score,
            input.questionsCount,
          ),
        )
      }
      return updated
    })
  }

  isCompleted(): boolean {
    return this.props.status === "completed"
  }

  toPrimitives() {
    return {
      cohortId: this.props.cohortId,
      completedAt: this.props.completedAt,
      completedQuestionsCount: this.props.completedQuestionsCount,
      courseId: this.props.courseId,
      createdAt: this.props.createdAt,
      id: this.props.id,
      lessonId: this.props.lessonId,
      score: this.props.score,
      startedAt: this.props.startedAt,
      status: this.props.status,
      studentId: this.props.studentId,
      updatedAt: this.props.updatedAt,
    }
  }
}
