import { randomBytes } from "crypto"
import { Effect, ParseResult, Schema } from "effect"

import { generateId } from "../../../database/mongodb/seed/generate-id"
import { AggregateRoot } from "../../shared/domain/aggregate-root"
import { VoucherAlreadyRedeemed } from "./errors/voucher-already-redeemed"
import { VoucherDetailsValidationError } from "./errors/voucher-details-validation"
import { VoucherGeneratedEvent } from "./events/voucher-generated.event"
import { VoucherRedeemedEvent } from "./events/voucher-redeemed.event"

export type VoucherCreateInput = {
  code: string
  courseId: string
  generatedAt?: Date
  id: string
  planId?: string
  redeemedAt?: Date
  status?: VoucherStatus
  studentId: string
  voucherRequestId: string
}

export type VoucherFactoryResult = Effect.Effect<
  Voucher,
  VoucherDetailsValidationError,
  never
>

export type VoucherGenerateInput = {
  courseId: string
  planId?: string
  studentId: string
  voucherRequestId: string
}

export type VoucherProps = {
  code: string
  courseId: string
  generatedAt: Date
  id: string
  planId?: string
  redeemedAt?: Date
  status: VoucherStatus
  studentId: string
  voucherRequestId: string
}

export type VoucherStatus = "pending" | "redeemed"

const VoucherCreateSchema = Schema.Struct({
  code: Schema.NonEmptyString,
  courseId: Schema.NonEmptyString,
  generatedAt: Schema.optional(Schema.DateFromSelf),
  id: Schema.NonEmptyString,
  planId: Schema.optional(Schema.NonEmptyString),
  redeemedAt: Schema.optional(Schema.DateFromSelf),
  status: Schema.optional(Schema.Literal("pending", "redeemed")),
  studentId: Schema.NonEmptyString,
  voucherRequestId: Schema.NonEmptyString,
})

export class Voucher extends AggregateRoot {
  private constructor(private readonly props: VoucherProps) {
    super(props.id)
  }

  static create(input: VoucherCreateInput): VoucherFactoryResult {
    const decode = Schema.decode(VoucherCreateSchema, { errors: "all" })

    return Effect.mapError(
      Effect.map(decode(input), (validated) => {
        return new Voucher({
          code: validated.code.trim().toUpperCase(),
          courseId: validated.courseId.trim(),
          generatedAt: validated.generatedAt ?? new Date(),
          id: validated.id.trim(),
          planId: validated.planId?.trim(),
          redeemedAt: validated.redeemedAt,
          status: validated.status ?? "pending",
          studentId: validated.studentId.trim(),
          voucherRequestId: validated.voucherRequestId.trim(),
        })
      }),
      (parseError) =>
        new VoucherDetailsValidationError({
          failures: Object.fromEntries(
            ParseResult.ArrayFormatter.formatErrorSync(parseError).map(
              (issue) => [issue.path.join("."), issue.message],
            ),
          ),
        }),
    )
  }

  static generate(input: VoucherGenerateInput): VoucherFactoryResult {
    const id = generateId()
    const code = randomBytes(3).toString("hex").toUpperCase()

    return Effect.map(
      Voucher.create({
        code,
        courseId: input.courseId,
        id,
        planId: input.planId,
        studentId: input.studentId,
        voucherRequestId: input.voucherRequestId,
      }),
      (voucher) => {
        voucher.collectEvent(
          new VoucherGeneratedEvent(
            voucher.id,
            voucher.props.voucherRequestId,
            voucher.props.studentId,
            voucher.props.code,
          ),
        )
        return voucher
      },
    )
  }

  redeem(): Effect.Effect<Voucher, VoucherAlreadyRedeemed, never> {
    if (this.props.status === "redeemed") {
      return Effect.fail(new VoucherAlreadyRedeemed())
    }

    const redeemed = new Voucher({
      ...this.props,
      redeemedAt: new Date(),
      status: "redeemed",
    })

    redeemed.collectEvent(
      new VoucherRedeemedEvent(
        redeemed.id,
        redeemed.props.studentId,
        redeemed.props.courseId,
      ),
    )

    return Effect.succeed(redeemed)
  }

  toPrimitives() {
    return {
      code: this.props.code,
      courseId: this.props.courseId,
      generatedAt: this.props.generatedAt,
      id: this.props.id,
      planId: this.props.planId,
      redeemedAt: this.props.redeemedAt,
      status: this.props.status,
      studentId: this.props.studentId,
      voucherRequestId: this.props.voucherRequestId,
    }
  }
}
