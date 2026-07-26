import { Effect, ParseResult, Schema } from "effect"

import { AggregateRoot } from "../../shared/domain/aggregate-root"
import { FollowUpSessionAlreadyCancelledError } from "./errors/follow-up-session-already-cancelled"
import { FollowUpSessionDetailsValidationError } from "./errors/follow-up-session-details-validation"
import {
  FollowUpReplayMadeAvailableEvent,
  FollowUpSessionCancelledEvent,
  FollowUpSessionCompletedEvent,
  FollowUpSessionRescheduledEvent,
  FollowUpSessionScheduledEvent,
} from "./events/follow-up-session.events"

export type FollowUpSessionCreateInput = {
  calendarEventId?: string
  cohortId: string
  createdAt?: Date
  endAt?: Date
  id: string
  meetingLink?: string
  modulePrerequisiteId?: string
  replayAvailable?: boolean
  replayUrl?: string
  scheduledAt: Date
  status?: FollowUpSessionStatus
  title: string
  updatedAt?: Date
}

export type FollowUpSessionFactoryResult = Effect.Effect<
  FollowUpSession,
  FollowUpSessionDetailsValidationError,
  never
>

export type FollowUpSessionProps = {
  calendarEventId?: string
  cohortId: string
  createdAt: Date
  endAt?: Date
  id: string
  meetingLink?: string
  modulePrerequisiteId?: string
  replayAvailable: boolean
  replayUrl?: string
  scheduledAt: Date
  status: FollowUpSessionStatus
  title: string
  updatedAt: Date
}

export type FollowUpSessionStatus = "cancelled" | "completed" | "scheduled"

const FollowUpSessionCreateSchema = Schema.Struct({
  calendarEventId: Schema.optional(Schema.String),
  cohortId: Schema.NonEmptyString,
  createdAt: Schema.optional(Schema.DateFromSelf),
  endAt: Schema.optional(Schema.DateFromSelf),
  id: Schema.NonEmptyString,
  meetingLink: Schema.optional(Schema.String),
  modulePrerequisiteId: Schema.optional(Schema.NonEmptyString),
  replayAvailable: Schema.optional(Schema.Boolean),
  replayUrl: Schema.optional(Schema.String),
  scheduledAt: Schema.DateFromSelf,
  status: Schema.optional(
    Schema.Literal("scheduled", "completed", "cancelled"),
  ),
  title: Schema.NonEmptyString,
  updatedAt: Schema.optional(Schema.DateFromSelf),
})

export class FollowUpSession extends AggregateRoot {
  private constructor(private readonly props: FollowUpSessionProps) {
    super(props.id)
  }

  static create(
    input: FollowUpSessionCreateInput,
  ): FollowUpSessionFactoryResult {
    const decode = Schema.decode(FollowUpSessionCreateSchema, { errors: "all" })

    return Effect.mapError(
      Effect.map(decode(input), (validated) => {
        const now = new Date()
        return new FollowUpSession({
          calendarEventId: validated.calendarEventId?.trim(),
          cohortId: validated.cohortId.trim(),
          createdAt: validated.createdAt ?? now,
          endAt: validated.endAt,
          id: validated.id.trim(),
          meetingLink: validated.meetingLink?.trim(),
          modulePrerequisiteId: validated.modulePrerequisiteId?.trim(),
          replayAvailable: validated.replayAvailable ?? false,
          replayUrl: validated.replayUrl?.trim(),
          scheduledAt: validated.scheduledAt,
          status: validated.status ?? "scheduled",
          title: validated.title.trim(),
          updatedAt: validated.updatedAt ?? now,
        })
      }),
      (parseError) =>
        new FollowUpSessionDetailsValidationError({
          failures: Object.fromEntries(
            ParseResult.ArrayFormatter.formatErrorSync(parseError).map(
              (issue) => [issue.path.join("."), issue.message],
            ),
          ),
        }),
    )
  }

  static schedule(input: {
    calendarEventId?: string
    cohortId: string
    endAt?: Date
    id: string
    meetingLink?: string
    modulePrerequisiteId?: string
    scheduledAt: Date
    title: string
  }): Effect.Effect<
    FollowUpSession,
    FollowUpSessionDetailsValidationError,
    never
  > {
    return Effect.map(
      FollowUpSession.create({ ...input, status: "scheduled" }),
      (session) => {
        session.collectEvent(
          new FollowUpSessionScheduledEvent(
            session.id,
            session.props.cohortId,
            session.props.scheduledAt,
            session.props.title,
            session.props.meetingLink,
          ),
        )
        return session
      },
    )
  }

  cancel(): Effect.Effect<
    FollowUpSession,
    FollowUpSessionAlreadyCancelledError,
    never
  > {
    if (this.isCancelled()) {
      return Effect.fail(
        new FollowUpSessionAlreadyCancelledError({ sessionId: this.id }),
      )
    }
    const now = new Date()
    const updated = new FollowUpSession({
      ...this.props,
      status: "cancelled",
      updatedAt: now,
    })
    updated.collectEvent(
      new FollowUpSessionCancelledEvent(updated.id, updated.props.cohortId),
    )
    return Effect.succeed(updated)
  }

  isCancelled(): boolean {
    return this.props.status === "cancelled"
  }

  isCompleted(): boolean {
    return this.props.status === "completed"
  }

  isScheduled(): boolean {
    return this.props.status === "scheduled"
  }

  makeReplayAvailable(replayUrl: string): FollowUpSession {
    const now = new Date()
    const updated = new FollowUpSession({
      ...this.props,
      replayAvailable: true,
      replayUrl,
      status: "completed",
      updatedAt: now,
    })
    updated.collectEvent(
      new FollowUpSessionCompletedEvent(updated.id, updated.props.cohortId),
    )
    updated.collectEvent(
      new FollowUpReplayMadeAvailableEvent(updated.id, replayUrl),
    )
    return updated
  }

  markCompleted(): FollowUpSession {
    const now = new Date()
    const updated = new FollowUpSession({
      ...this.props,
      status: "completed",
      updatedAt: now,
    })
    updated.collectEvent(
      new FollowUpSessionCompletedEvent(updated.id, updated.props.cohortId),
    )
    return updated
  }

  reschedule(
    newDate: Date,
    newEndAt?: Date,
  ): Effect.Effect<
    FollowUpSession,
    FollowUpSessionAlreadyCancelledError,
    never
  > {
    if (this.isCancelled()) {
      return Effect.fail(
        new FollowUpSessionAlreadyCancelledError({ sessionId: this.id }),
      )
    }
    const previousDate = this.props.scheduledAt
    const now = new Date()
    const updated = new FollowUpSession({
      ...this.props,
      endAt: newEndAt,
      scheduledAt: newDate,
      updatedAt: now,
    })
    updated.collectEvent(
      new FollowUpSessionRescheduledEvent(
        updated.id,
        updated.props.cohortId,
        previousDate,
        newDate,
      ),
    )
    return Effect.succeed(updated)
  }

  toPrimitives() {
    return {
      calendarEventId: this.props.calendarEventId,
      cohortId: this.props.cohortId,
      createdAt: this.props.createdAt,
      endAt: this.props.endAt,
      id: this.props.id,
      meetingLink: this.props.meetingLink,
      modulePrerequisiteId: this.props.modulePrerequisiteId,
      replayAvailable: this.props.replayAvailable,
      replayUrl: this.props.replayUrl,
      scheduledAt: this.props.scheduledAt,
      status: this.props.status,
      title: this.props.title,
      updatedAt: this.props.updatedAt,
    }
  }

  updateDetails(input: {
    meetingLink?: null | string
    modulePrerequisiteId?: null | string
    title?: string
  }): Effect.Effect<
    FollowUpSession,
    FollowUpSessionAlreadyCancelledError,
    never
  > {
    if (this.isCancelled()) {
      return Effect.fail(
        new FollowUpSessionAlreadyCancelledError({ sessionId: this.id }),
      )
    }
    const now = new Date()
    const updated = new FollowUpSession({
      ...this.props,
      meetingLink:
        input.meetingLink === null
          ? undefined
          : (input.meetingLink ?? this.props.meetingLink),
      modulePrerequisiteId:
        input.modulePrerequisiteId === null
          ? undefined
          : (input.modulePrerequisiteId ?? this.props.modulePrerequisiteId),
      title: input.title ?? this.props.title,
      updatedAt: now,
    })
    return Effect.succeed(updated)
  }
}
