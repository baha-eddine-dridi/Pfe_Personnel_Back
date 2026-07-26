import { Effect, ParseResult, Schema } from "effect"

import { AggregateRoot } from "../../shared/domain/aggregate-root"
import { EnrollmentDetailsValidationError } from "./errors/enrollment-details-validation"
import { StudentEnrolledEvent } from "./events/enrollment.events"
import { EnrollmentLessonCompletedEvent } from "./events/enrollment-lesson-completed.event"
import { EnrollmentModuleCompletedEvent } from "./events/enrollment-module-completed.event"
import { LessonStartedEvent } from "./events/lesson-started.event"

export type EnrollmentCreateInput = {
  cohortId: string
  completedLessonsCount?: number
  createdAt?: Date
  enrolledAt?: Date
  id: string
  lessonProgressPointer?: string
  moduleProgressPointer?: string
  score?: number
  studentId: string
  subscriptionId: string
  updatedAt?: Date
}

export type EnrollmentFactoryResult = Effect.Effect<
  Enrollment,
  EnrollmentDetailsValidationError,
  never
>

export type EnrollmentProps = {
  cohortId: string
  completedLessonsCount: number
  createdAt: Date
  enrolledAt: Date
  id: string
  lessonProgressPointer?: string
  moduleProgressPointer?: string
  score: number
  studentId: string
  subscriptionId: string
  updatedAt: Date
}

const EnrollmentCreateSchema = Schema.Struct({
  cohortId: Schema.NonEmptyString,
  completedLessonsCount: Schema.optional(
    Schema.Number.pipe(Schema.greaterThanOrEqualTo(0)),
  ),
  createdAt: Schema.optional(Schema.DateFromSelf),
  enrolledAt: Schema.optional(Schema.DateFromSelf),
  id: Schema.NonEmptyString,
  lessonProgressPointer: Schema.optional(Schema.String),
  moduleProgressPointer: Schema.optional(Schema.String),
  score: Schema.optional(Schema.Number.pipe(Schema.greaterThanOrEqualTo(0))),
  studentId: Schema.NonEmptyString,
  subscriptionId: Schema.NonEmptyString,
  updatedAt: Schema.optional(Schema.DateFromSelf),
})

export class Enrollment extends AggregateRoot {
  private constructor(private readonly props: EnrollmentProps) {
    super(props.id)
  }

  static create(input: EnrollmentCreateInput): EnrollmentFactoryResult {
    const decode = Schema.decode(EnrollmentCreateSchema, { errors: "all" })

    return Effect.mapError(
      Effect.map(decode(input), (validated) => {
        const now = new Date()

        const enrollment = new Enrollment({
          cohortId: validated.cohortId.trim(),
          completedLessonsCount: validated.completedLessonsCount ?? 0,
          createdAt: validated.createdAt ?? now,
          enrolledAt: validated.enrolledAt ?? now,
          id: validated.id.trim(),
          lessonProgressPointer: validated.lessonProgressPointer,
          moduleProgressPointer: validated.moduleProgressPointer,
          score: validated.score ?? 0,
          studentId: validated.studentId.trim(),
          subscriptionId: validated.subscriptionId.trim(),
          updatedAt: validated.updatedAt ?? now,
        })

        enrollment.collectEvent(
          new StudentEnrolledEvent(
            enrollment.props.cohortId,
            enrollment.props.studentId,
          ),
        )

        return enrollment
      }),
      (parseError) =>
        new EnrollmentDetailsValidationError({
          failures: Object.fromEntries(
            ParseResult.ArrayFormatter.formatErrorSync(parseError).map(
              (issue) => [issue.path.join("."), issue.message],
            ),
          ),
        }),
    )
  }

  completeLesson(params: {
    gainedScore: number
    isModuleLastLesson: boolean
    lessonId: string
    moduleId: string
  }): Enrollment {
    const updated = new Enrollment({
      ...this.props,
      completedLessonsCount: this.props.completedLessonsCount + 1,
      score: this.props.score + params.gainedScore,
      updatedAt: new Date(),
    })

    updated.collectEvent(
      new EnrollmentLessonCompletedEvent(
        this.id,
        params.lessonId,
        params.moduleId,
        params.gainedScore,
      ),
    )

    if (params.isModuleLastLesson) {
      updated.collectEvent(
        new EnrollmentModuleCompletedEvent(this.id, params.moduleId),
      )
    }

    return updated
  }

  startLesson(params: {
    isModuleFirstLesson: boolean
    lessonId: string
    moduleId: string
  }): Enrollment {
    const updated = new Enrollment({
      ...this.props,
      lessonProgressPointer: params.lessonId,
      moduleProgressPointer: params.isModuleFirstLesson
        ? params.moduleId
        : this.props.moduleProgressPointer,
      updatedAt: new Date(),
    })

    updated.collectEvent(
      new LessonStartedEvent(this.id, params.lessonId, params.moduleId),
    )

    return updated
  }

  toPrimitives() {
    return {
      cohortId: this.props.cohortId,
      completedLessonsCount: this.props.completedLessonsCount,
      createdAt: this.props.createdAt,
      enrolledAt: this.props.enrolledAt,
      id: this.props.id,
      lessonProgressPointer: this.props.lessonProgressPointer,
      moduleProgressPointer: this.props.moduleProgressPointer,
      score: this.props.score,
      studentId: this.props.studentId,
      subscriptionId: this.props.subscriptionId,
      updatedAt: this.props.updatedAt,
    }
  }
}
