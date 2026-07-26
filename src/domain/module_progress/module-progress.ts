import { Effect, ParseResult, Schema } from "effect"

import { AggregateRoot } from "../../shared/domain/aggregate-root"
import { ModuleProgressDetailsValidationError } from "./errors/module-progress-details-validation"
import { ModuleCompletedEvent } from "./events/module-completed.event"

export type ModuleProgressCreateInput = {
  cohortId: string
  completedAt?: Date
  completedLessonsCount?: number
  courseId: string
  createdAt?: Date
  id: string
  lessonProgressPointer?: string
  moduleId: string
  score?: number
  startedAt?: Date
  status?: "completed" | "started"
  studentId: string
  updatedAt?: Date
}

export type ModuleProgressFactoryResult = Effect.Effect<
  ModuleProgress,
  ModuleProgressDetailsValidationError,
  never
>

export type ModuleProgressProps = {
  cohortId: string
  completedAt?: Date
  completedLessonsCount: number
  courseId: string
  createdAt: Date
  id: string
  lessonProgressPointer?: string
  moduleId: string
  score: number
  startedAt: Date
  status: "completed" | "started"
  studentId: string
  updatedAt: Date
}

const ModuleProgressCreateSchema = Schema.Struct({
  cohortId: Schema.NonEmptyString,
  completedAt: Schema.optional(Schema.DateFromSelf),
  courseId: Schema.NonEmptyString,
  createdAt: Schema.optional(Schema.DateFromSelf),
  id: Schema.NonEmptyString,
  lessonProgressPointer: Schema.optional(Schema.String),
  moduleId: Schema.NonEmptyString,
  startedAt: Schema.optional(Schema.DateFromSelf),
  studentId: Schema.NonEmptyString,
  updatedAt: Schema.optional(Schema.DateFromSelf),
})

export class ModuleProgress extends AggregateRoot {
  private constructor(private readonly props: ModuleProgressProps) {
    super(props.id)
  }

  static create(input: ModuleProgressCreateInput): ModuleProgressFactoryResult {
    const decode = Schema.decode(ModuleProgressCreateSchema, {
      errors: "all",
    })

    return Effect.mapError(
      Effect.map(decode(input), (validated) => {
        const now = new Date()

        return new ModuleProgress({
          cohortId: validated.cohortId.trim(),
          completedAt: validated.completedAt,
          completedLessonsCount: input.completedLessonsCount ?? 0,
          courseId: validated.courseId.trim(),
          createdAt: validated.createdAt ?? now,
          id: validated.id.trim(),
          lessonProgressPointer: validated.lessonProgressPointer,
          moduleId: validated.moduleId.trim(),
          score: input.score ?? 0,
          startedAt: validated.startedAt ?? now,
          status: input.status ?? "started",
          studentId: validated.studentId.trim(),
          updatedAt: validated.updatedAt ?? now,
        })
      }),
      (parseError) =>
        new ModuleProgressDetailsValidationError({
          failures: Object.fromEntries(
            ParseResult.ArrayFormatter.formatErrorSync(parseError).map(
              (issue) => [issue.path.join("."), issue.message],
            ),
          ),
        }),
    )
  }

  completeLesson(input: {
    gainedScore: number
    lessonsCount: number
  }): ModuleProgress {
    if (this.isCompleted()) return this
    if (this.props.completedLessonsCount >= input.lessonsCount) return this
    const updated = new ModuleProgress({
      ...this.props,
      completedLessonsCount: this.props.completedLessonsCount + 1,
      score: this.props.score + input.gainedScore,
      updatedAt: new Date(),
    })
    if (updated.props.completedLessonsCount === input.lessonsCount) {
      const now = new Date()
      const completed = new ModuleProgress({
        ...updated.props,
        completedAt: now,
        status: "completed",
        updatedAt: now,
      })
      completed.collectEvent(
        new ModuleCompletedEvent(
          completed.props.cohortId,
          completed.props.courseId,
          completed.props.moduleId,
          completed.props.studentId,
        ),
      )
      return completed
    }
    return updated
  }

  isCompleted(): boolean {
    return this.props.status === "completed"
  }

  startLesson(input: {
    lessonId: string
    lessonsCount: number
  }): ModuleProgress {
    if (this.isCompleted()) return this
    if (this.props.completedLessonsCount >= input.lessonsCount) return this
    return new ModuleProgress({
      ...this.props,
      lessonProgressPointer: input.lessonId,
      updatedAt: new Date(),
    })
  }

  toPrimitives() {
    return {
      cohortId: this.props.cohortId,
      completedAt: this.props.completedAt,
      completedLessonsCount: this.props.completedLessonsCount,
      courseId: this.props.courseId,
      createdAt: this.props.createdAt,
      id: this.props.id,
      lessonProgressPointer: this.props.lessonProgressPointer,
      moduleId: this.props.moduleId,
      score: this.props.score,
      startedAt: this.props.startedAt,
      status: this.props.status,
      studentId: this.props.studentId,
      updatedAt: this.props.updatedAt,
    }
  }
}
