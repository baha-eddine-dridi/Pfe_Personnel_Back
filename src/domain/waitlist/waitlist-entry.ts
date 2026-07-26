import { Effect, ParseResult, Schema } from "effect"

import { AggregateRoot } from "../../shared/domain/aggregate-root"
import { WaitlistEntryAlreadyFulfilledError } from "./errors/waitlist-entry-already-fulfilled"
import { WaitlistEntryDetailsValidationError } from "./errors/waitlist-entry-details-validation"
import { WaitlistEntryFulfilledEvent } from "./events/waitlist.events"

export type WaitlistEntryCreateInput = {
  cohortId?: string
  courseId: string
  createdAt?: Date
  handledAt?: Date
  id: string
  status?: WaitlistStatus
  studentId: string
  updatedAt?: Date
}

export type WaitlistEntryFactoryResult = Effect.Effect<
  WaitlistEntry,
  WaitlistEntryDetailsValidationError,
  never
>

export type WaitlistEntryProps = {
  cohortId?: string
  courseId: string
  createdAt: Date
  handledAt?: Date
  id: string
  status: WaitlistStatus
  studentId: string
  updatedAt: Date
}

export type WaitlistStatus = "fulfilled" | "pending"

const WaitlistEntryCreateSchema = Schema.Struct({
  cohortId: Schema.optional(Schema.NonEmptyString),
  courseId: Schema.NonEmptyString,
  createdAt: Schema.optional(Schema.DateFromSelf),
  handledAt: Schema.optional(Schema.DateFromSelf),
  id: Schema.NonEmptyString,
  status: Schema.optional(Schema.Literal("pending", "fulfilled")),
  studentId: Schema.NonEmptyString,
  updatedAt: Schema.optional(Schema.DateFromSelf),
})

/**
 * WaitlistEntry — Aggregate Root (DDD)
 *
 * Represents a student's position on the waitlist for a course.
 *
 * Business rules:
 *  1. A student can only have one pending entry per course.
 *  2. Only a pending entry can be fulfilled.
 */
export class WaitlistEntry extends AggregateRoot {
  private constructor(private readonly props: WaitlistEntryProps) {
    super(props.id)
  }

  static create(input: WaitlistEntryCreateInput): WaitlistEntryFactoryResult {
    const decode = Schema.decode(WaitlistEntryCreateSchema, { errors: "all" })

    return Effect.mapError(
      Effect.map(decode(input), (validated) => {
        const now = new Date()
        const entry = new WaitlistEntry({
          cohortId: validated.cohortId?.trim(),
          courseId: validated.courseId.trim(),
          createdAt: validated.createdAt ?? now,
          handledAt: validated.handledAt,
          id: validated.id.trim(),
          status: validated.status ?? "pending",
          studentId: validated.studentId.trim(),
          updatedAt: validated.updatedAt ?? now,
        })
        return entry
      }),
      (parseError) =>
        new WaitlistEntryDetailsValidationError({
          failures: Object.fromEntries(
            ParseResult.ArrayFormatter.formatErrorSync(parseError).map(
              (issue) => [issue.path.join("."), issue.message],
            ),
          ),
        }),
    )
  }

  /**
   * Called when a cohort slot opens and the student is enrolled.
   * Records the cohort and sets handledAt.
   * Emits: WaitlistEntryFulfilledEvent
   */
  fulfill(
    cohortId: string,
  ): Effect.Effect<WaitlistEntry, WaitlistEntryAlreadyFulfilledError, never> {
    if (!this.isPending()) {
      return Effect.fail(new WaitlistEntryAlreadyFulfilledError())
    }
    const now = new Date()
    const updated = new WaitlistEntry({
      ...this.props,
      cohortId,
      handledAt: now,
      status: "fulfilled",
      updatedAt: now,
    })
    updated.collectEvent(new WaitlistEntryFulfilledEvent(this.id))
    return Effect.succeed(updated)
  }

  isFulfilled(): boolean {
    return this.props.status === "fulfilled"
  }
  isPending(): boolean {
    return this.props.status === "pending"
  }

  toPrimitives() {
    return {
      cohortId: this.props.cohortId,
      courseId: this.props.courseId,
      createdAt: this.props.createdAt,
      handledAt: this.props.handledAt,
      id: this.props.id,
      status: this.props.status,
      studentId: this.props.studentId,
      updatedAt: this.props.updatedAt,
    }
  }
}
