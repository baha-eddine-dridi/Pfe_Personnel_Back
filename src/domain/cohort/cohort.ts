import { Effect, ParseResult, Schema } from "effect"

import { AggregateRoot } from "../../shared/domain/aggregate-root"
import { BadCohortTimestampsOrderError } from "./errors/bad-cohort-timestamps-order"
import { CohortAlreadyFinishedError } from "./errors/cohort-already-finished"
import { CohortDetailsValidationError } from "./errors/cohort-details-validation"
import { InvalidCohortDateRangeError } from "./errors/invalid-cohort-date-range"
import {
  CohortCompletedEvent,
  CohortCreatedEvent,
  InstructorAssignedToCohortEvent,
  InstructorRemovedFromCohortEvent,
  StudentRemovedFromCohortEvent,
} from "./events/cohort.events"

export type CohortCreateInput = {
  courseId: string
  createdAt?: Date
  endDate?: Date
  id: string
  instructorsCount?: number
  name: string
  startDate: Date
  status: CohortStatus
  studentsCount?: number
  updatedAt?: Date
}

export type CohortFactoryResult = Effect.Effect<
  Cohort,
  | BadCohortTimestampsOrderError
  | CohortDetailsValidationError
  | InvalidCohortDateRangeError,
  never
>

export type CohortProps = {
  courseId: string
  createdAt: Date
  endDate?: Date
  id: string
  instructorsCount: number
  name: string
  startDate: Date
  status: CohortStatus
  studentsCount: number
  updatedAt: Date
}

export type CohortStatus = "finished" | "incoming" | "ongoing"

const CohortCreateSchema = Schema.Struct({
  courseId: Schema.NonEmptyString,
  createdAt: Schema.optional(Schema.DateFromSelf),
  endDate: Schema.optional(Schema.DateFromSelf),
  id: Schema.NonEmptyString,
  instructorsCount: Schema.optional(
    Schema.Number.pipe(Schema.greaterThanOrEqualTo(0)),
  ),
  name: Schema.NonEmptyString,
  startDate: Schema.DateFromSelf,
  status: Schema.Literal("ongoing", "finished", "incoming"),
  studentsCount: Schema.optional(
    Schema.Number.pipe(Schema.greaterThanOrEqualTo(0)),
  ),
  updatedAt: Schema.optional(Schema.DateFromSelf),
})

/**
 * Cohort — Aggregate Root (DDD)
 *
 * Business rules:
 *  1. endDate must be strictly after startDate.
 *
 * The repository persists Cohort atomically.
 */
export class Cohort extends AggregateRoot {
  private constructor(private readonly props: CohortProps) {
    super(props.id)
  }

  static create(input: CohortCreateInput): CohortFactoryResult {
    const decode = Schema.decode(CohortCreateSchema, { errors: "all" })

    return Effect.gen(function* (_) {
      const validated = yield* _(
        Effect.mapError(
          decode(input),
          (parseError) =>
            new CohortDetailsValidationError({
              failures: Object.fromEntries(
                ParseResult.ArrayFormatter.formatErrorSync(parseError).map(
                  (issue) => [issue.path.join("."), issue.message],
                ),
              ),
            }),
        ),
      )

      // Rule 1
      if (validated.endDate && validated.endDate <= validated.startDate) {
        return yield* _(Effect.fail(new InvalidCohortDateRangeError()))
      }

      const now = new Date()
      const createdAt = input.createdAt ?? now
      const updatedAt = input.updatedAt ?? now

      // Rule 2
      if (!(createdAt <= updatedAt)) {
        return yield* _(Effect.fail(new BadCohortTimestampsOrderError()))
      }

      return new Cohort({
        courseId: validated.courseId.trim(),
        createdAt,
        endDate: validated.endDate,
        id: validated.id.trim(),
        instructorsCount: validated.instructorsCount ?? 0,
        name: validated.name.trim(),
        startDate: validated.startDate,
        status: validated.status,
        studentsCount: validated.studentsCount ?? 0,
        updatedAt,
      })
    })
  }

  /**
   * Convenience factory: creates an "ongoing" cohort and emits CohortCreatedEvent.
   * Combines create() + event emission in a single step.
   */
  static startCohort(input: {
    courseId: string
    endDate?: Date
    id: string
    name: string
    startDate: Date
  }): CohortFactoryResult {
    return Effect.gen(function* (_) {
      const cohort = yield* _(
        Cohort.create({
          ...input,
          status: "ongoing",
        }),
      )

      cohort.collectEvent(
        new CohortCreatedEvent(cohort.id, cohort.props.courseId),
      )

      return cohort
    })
  }

  addInstructor(instructorId: string): Cohort {
    if (this.isFinished()) {
      throw new CohortAlreadyFinishedError()
    }

    const updated = new Cohort({
      ...this.props,
      instructorsCount: this.props.instructorsCount + 1,
      updatedAt: new Date(),
    })

    updated.collectEvent(
      new InstructorAssignedToCohortEvent(updated.id, instructorId),
    )

    return updated
  }

  addStudent(): Cohort {
    if (this.isFinished()) {
      throw new CohortAlreadyFinishedError()
    }

    return new Cohort({
      ...this.props,
      studentsCount: this.props.studentsCount + 1,
      updatedAt: new Date(),
    })
  }

  endCohort(date: Date = new Date()): Cohort {
    const ended = new Cohort({
      ...this.props,
      endDate: date,
      status: "finished",
      updatedAt: date,
    })

    ended.collectEvent(new CohortCompletedEvent(ended.id, ended.props.courseId))

    return ended
  }

  hasStarted(): boolean {
    return this.props.status !== "incoming"
  }

  isFinished(): boolean {
    return this.props.status === "finished"
  }

  isOngoing(): boolean {
    return this.props.status === "ongoing"
  }

  removeInstructor(instructorId: string): Cohort {
    const updated = new Cohort({
      ...this.props,
      instructorsCount: Math.max(0, this.props.instructorsCount - 1),
      updatedAt: new Date(),
    })

    updated.collectEvent(
      new InstructorRemovedFromCohortEvent(updated.id, instructorId),
    )

    return updated
  }

  removeStudent(studentId: string, enrollmentId: string): Cohort {
    const updated = new Cohort({
      ...this.props,
      studentsCount: Math.max(0, this.props.studentsCount - 1),
      updatedAt: new Date(),
    })

    updated.collectEvent(
      new StudentRemovedFromCohortEvent(updated.id, studentId, enrollmentId),
    )

    return updated
  }

  softDelete(): Cohort {
    return new Cohort({
      ...this.props,
      status: "finished",
      updatedAt: new Date(),
    })
  }

  toPrimitives() {
    return {
      courseId: this.props.courseId,
      createdAt: this.props.createdAt,
      endDate: this.props.endDate,
      id: this.props.id,
      instructorsCount: this.props.instructorsCount,
      name: this.props.name,
      startDate: this.props.startDate,
      status: this.props.status,
      studentsCount: this.props.studentsCount,
      updatedAt: this.props.updatedAt,
    }
  }

  updateDetails(input: {
    endDate?: Date
    name?: string
    startDate?: Date
  }): Cohort {
    const now = new Date()
    const newName = input.name ?? this.props.name
    const newStartDate = input.startDate ?? this.props.startDate
    const newEndDate =
      input.endDate !== undefined ? input.endDate : this.props.endDate

    // Recompute status from dates unless the cohort was explicitly terminated
    let newStatus: CohortStatus = this.props.status
    if (this.props.status !== "finished") {
      if (newEndDate && newEndDate <= now) {
        newStatus = "finished"
      } else if (newStartDate <= now) {
        newStatus = "ongoing"
      } else {
        newStatus = "incoming"
      }
    }

    return new Cohort({
      ...this.props,
      endDate: newEndDate,
      name: newName,
      startDate: newStartDate,
      status: newStatus,
      updatedAt: now,
    })
  }
}
