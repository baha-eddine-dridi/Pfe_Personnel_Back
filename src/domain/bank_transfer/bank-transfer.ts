import { Effect, ParseResult, Schema } from "effect"

import { AggregateRoot } from "../../shared/domain/aggregate-root"
import { BankTransferDetailsValidationError } from "./errors/bank-transfer-details-validation"
import { BankTransferApprovedEvent } from "./events/bank-transfer-approved.event"
import { BankTransferRejectedEvent } from "./events/bank-transfer-rejected.event"
import { BankTransferSubmittedEvent } from "./events/bank-transfer-submitted.event"

export type BankTransferCreateInput = {
  bankTransferDocumentURL: string
  courseId: string
  createdAt?: Date
  deletedAt?: Date
  id: string
  planId?: string
  reviewedAt?: Date
  status?: BankTransferStatus
  studentId: string
  submittedAt?: Date
  updatedAt?: Date
}

export type BankTransferFactoryResult = Effect.Effect<
  BankTransfer,
  BankTransferDetailsValidationError,
  never
>

export type BankTransferProps = {
  bankTransferDocumentURL: string
  courseId: string
  createdAt: Date
  deletedAt?: Date
  id: string
  planId?: string
  reviewedAt?: Date
  status: BankTransferStatus
  studentId: string
  submittedAt: Date
  updatedAt: Date
}

export type BankTransferStatus = "accepted" | "pending" | "rejected"

const BankTransferCreateSchema = Schema.Struct({
  bankTransferDocumentURL: Schema.NonEmptyString,
  courseId: Schema.NonEmptyString,
  createdAt: Schema.optional(Schema.DateFromSelf),
  deletedAt: Schema.optional(Schema.DateFromSelf),
  id: Schema.NonEmptyString,
  planId: Schema.optional(Schema.NonEmptyString),
  reviewedAt: Schema.optional(Schema.DateFromSelf),
  status: Schema.optional(Schema.Literal("pending", "accepted", "rejected")),
  studentId: Schema.NonEmptyString,
  submittedAt: Schema.optional(Schema.DateFromSelf),
  updatedAt: Schema.optional(Schema.DateFromSelf),
})

export class BankTransfer extends AggregateRoot {
  private constructor(private readonly props: BankTransferProps) {
    super(props.id)
  }

  static create(input: BankTransferCreateInput): BankTransferFactoryResult {
    const decode = Schema.decode(BankTransferCreateSchema, { errors: "all" })

    return Effect.mapError(
      Effect.flatMap(decode(input), (validated) => {
        const now = new Date()
        const submittedAt = validated.submittedAt ?? now

        if (validated.reviewedAt && validated.reviewedAt < submittedAt) {
          return Effect.fail(
            new BankTransferDetailsValidationError({
              failures: {
                reviewedAt: "reviewedAt cannot be earlier than submittedAt",
              },
            }),
          )
        }

        const bankTransfer = new BankTransfer({
          bankTransferDocumentURL: validated.bankTransferDocumentURL.trim(),
          courseId: validated.courseId.trim(),
          createdAt: validated.createdAt ?? now,
          deletedAt: validated.deletedAt,
          id: validated.id.trim(),
          planId: validated.planId?.trim(),
          reviewedAt: validated.reviewedAt,
          status: validated.status ?? "pending",
          studentId: validated.studentId.trim(),
          submittedAt,
          updatedAt: validated.updatedAt ?? now,
        })

        bankTransfer.collectEvent(
          new BankTransferSubmittedEvent(bankTransfer.id),
        )

        return Effect.succeed(bankTransfer)
      }),
      (error) =>
        error instanceof BankTransferDetailsValidationError
          ? error
          : new BankTransferDetailsValidationError({
              failures: Object.fromEntries(
                ParseResult.ArrayFormatter.formatErrorSync(error).map(
                  (issue) => [issue.path.join("."), issue.message],
                ),
              ),
            }),
    )
  }

  approve(): BankTransfer {
    const now = new Date()

    const updated = new BankTransfer({
      ...this.props,
      reviewedAt: now,
      status: "accepted",
      updatedAt: now,
    })

    updated.collectEvent(new BankTransferApprovedEvent(this.id))

    return updated
  }

  reject(): BankTransfer {
    const now = new Date()

    const updated = new BankTransfer({
      ...this.props,
      reviewedAt: now,
      status: "rejected",
      updatedAt: now,
    })

    updated.collectEvent(new BankTransferRejectedEvent(this.id))

    return updated
  }

  toPrimitives() {
    return {
      bankTransferDocumentURL: this.props.bankTransferDocumentURL,
      courseId: this.props.courseId,
      createdAt: this.props.createdAt,
      deletedAt: this.props.deletedAt,
      id: this.props.id,
      planId: this.props.planId,
      reviewedAt: this.props.reviewedAt,
      status: this.props.status,
      studentId: this.props.studentId,
      submittedAt: this.props.submittedAt,
      updatedAt: this.props.updatedAt,
    }
  }
}
