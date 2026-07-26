import { Effect, ParseResult, Schema } from "effect"

import { AggregateRoot } from "../../shared/domain/aggregate-root"
import { FollowUpAttendanceMarkedEvent } from "./events/attendance.events"

export type AttendanceRecordCreateInput = {
  createdAt?: Date
  followUpSessionId: string
  id: string
  markedAt?: Date
  status: AttendanceStatus
  studentId: string
}

export type AttendanceRecordFactoryResult = Effect.Effect<
  AttendanceRecord,
  AttendanceRecordDetailsValidationError,
  never
>

export type AttendanceRecordProps = {
  createdAt: Date
  followUpSessionId: string
  id: string
  markedAt: Date
  status: AttendanceStatus
  studentId: string
}

export type AttendanceStatus = "absent" | "present"

import { Data } from "effect"

export class AttendanceRecordDetailsValidationError extends Data.TaggedError(
  "AttendanceRecordDetailsValidationError",
)<{
  readonly failures: Readonly<Record<string, string>>
}> {}

const AttendanceRecordCreateSchema = Schema.Struct({
  createdAt: Schema.optional(Schema.DateFromSelf),
  followUpSessionId: Schema.NonEmptyString,
  id: Schema.NonEmptyString,
  markedAt: Schema.optional(Schema.DateFromSelf),
  status: Schema.Literal("present", "absent"),
  studentId: Schema.NonEmptyString,
})

export class AttendanceRecord extends AggregateRoot {
  private constructor(private readonly props: AttendanceRecordProps) {
    super(props.id)
  }

  static create(
    input: AttendanceRecordCreateInput,
  ): AttendanceRecordFactoryResult {
    const decode = Schema.decode(AttendanceRecordCreateSchema, {
      errors: "all",
    })

    return Effect.mapError(
      Effect.map(decode(input), (validated) => {
        const now = new Date()
        const record = new AttendanceRecord({
          createdAt: validated.createdAt ?? now,
          followUpSessionId: validated.followUpSessionId.trim(),
          id: validated.id.trim(),
          markedAt: validated.markedAt ?? now,
          status: validated.status,
          studentId: validated.studentId.trim(),
        })
        record.collectEvent(
          new FollowUpAttendanceMarkedEvent(
            record.id,
            record.props.followUpSessionId,
            record.props.studentId,
            record.props.status,
          ),
        )
        return record
      }),
      (parseError) =>
        new AttendanceRecordDetailsValidationError({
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
      createdAt: this.props.createdAt,
      followUpSessionId: this.props.followUpSessionId,
      id: this.props.id,
      markedAt: this.props.markedAt,
      status: this.props.status,
      studentId: this.props.studentId,
    }
  }
}
