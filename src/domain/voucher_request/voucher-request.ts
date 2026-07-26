import { Effect, ParseResult, Schema } from "effect"

import { generateId } from "../../../database/mongodb/seed/generate-id"
import { AggregateRoot } from "../../shared/domain/aggregate-root"
import { VoucherRequestAlreadyHandled } from "./errors/voucher-request-already-handled"
import { VoucherRequestValidationError } from "./errors/voucher-request-validation"
import { VoucherRequestApprovedEvent } from "./events/voucher-request-approved"
import { VoucherRequestRejectedEvent } from "./events/voucher-request-rejected"

/** Input for the {@link VoucherRequest.create} factory method. */
export type VoucherRequestCreateInput = {
  courseId: string
  deletedAt?: Date
  handledAt?: Date
  id?: string
  planId?: string
  requestedAt: Date
  status?: VoucherRequestStatus
  studentId: string
}

export type VoucherRequestFactoryResult = Effect.Effect<
  VoucherRequest,
  VoucherRequestValidationError,
  never
>

export type VoucherRequestProps = {
  courseId: string
  deletedAt?: Date
  handledAt?: Date
  planId?: string
  requestedAt: Date
  status: VoucherRequestStatus
  studentId: string
}

export type VoucherRequestStatus = "approved" | "pending" | "rejected"

const VoucherRequestCreateSchema = Schema.Struct({
  courseId: Schema.NonEmptyString,
  deletedAt: Schema.optional(Schema.DateFromSelf),
  handledAt: Schema.optional(Schema.DateFromSelf),
  planId: Schema.optional(Schema.NonEmptyString),
  requestedAt: Schema.DateFromSelf,
  status: Schema.optional(Schema.Literal("pending", "approved", "rejected")),
  studentId: Schema.NonEmptyString,
})

export class VoucherRequest extends AggregateRoot {
  private constructor(
    id: string,
    private readonly props: VoucherRequestProps,
  ) {
    super(id)
  }

  static create(input: VoucherRequestCreateInput): VoucherRequestFactoryResult {
    const decode = Schema.decode(VoucherRequestCreateSchema, { errors: "all" })

    return Effect.mapError(
      Effect.map(decode(input), (validated) => {
        return new VoucherRequest(input.id ?? generateId(), {
          courseId: validated.courseId.trim(),
          deletedAt: validated.deletedAt,
          handledAt: validated.handledAt,
          planId: validated.planId?.trim(),
          requestedAt: validated.requestedAt,
          status: validated.status ?? "pending",
          studentId: validated.studentId.trim(),
        })
      }),
      (parseError) =>
        new VoucherRequestValidationError({
          failures: Object.fromEntries(
            ParseResult.ArrayFormatter.formatErrorSync(parseError).map(
              (issue) => [issue.path.join("."), issue.message],
            ),
          ),
        }),
    )
  }

  /**
   * Approve the request and generate a new Voucher linked to the subscription.
   */
  approve(): Effect.Effect<
    VoucherRequest,
    VoucherRequestAlreadyHandled | VoucherRequestValidationError,
    never
  > {
    const self = this
    return Effect.gen(function* (_) {
      if (!self.isPending())
        return yield* _(Effect.fail(new VoucherRequestAlreadyHandled()))

      const updated = yield* _(
        VoucherRequest.create({
          ...self.props,
          handledAt: new Date(),
          id: self.id,
          status: "approved",
        }),
      )

      updated.collectEvent(new VoucherRequestApprovedEvent(updated.id))

      return updated
    })
  }

  isPending(): boolean {
    return this.props.status === "pending"
  }

  reject(): Effect.Effect<
    VoucherRequest,
    VoucherRequestAlreadyHandled | VoucherRequestValidationError,
    never
  > {
    const self = this
    return Effect.gen(function* (_) {
      if (!self.isPending())
        return yield* _(Effect.fail(new VoucherRequestAlreadyHandled()))

      const updated = yield* _(
        VoucherRequest.create({
          ...self.props,
          handledAt: new Date(),
          id: self.id,
          status: "rejected",
        }),
      )

      updated.collectEvent(new VoucherRequestRejectedEvent(updated.id))

      return updated
    })
  }

  toPrimitives() {
    return {
      courseId: this.props.courseId,
      deletedAt: this.props.deletedAt,
      handledAt: this.props.handledAt,
      id: this.id,
      planId: this.props.planId,
      requestedAt: this.props.requestedAt,
      status: this.props.status,
      studentId: this.props.studentId,
    }
  }
}

// Schema validation errors are mapped from ParseResult.ParseError to VoucherRequestValidationError,
// a tagged error class exposing { attribute, message } per failed field.
// This keeps the domain layer free of Effect internals (ParseResult)
// while giving consumers structured, actionable validation details.
