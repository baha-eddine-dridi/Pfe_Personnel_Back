import { Command } from "@nestjs/cqrs"
import { Effect } from "effect"

import { StudentAlreadyEnrolledError } from "../../../../domain/enrollment/errors/student-already-enrolled"
import { VoucherRequestAlreadyExist } from "../../../../domain/voucher_request/errors/voucher-request-already-exist"
import { VoucherRequestValidationError } from "../../../../domain/voucher_request/errors/voucher-request-validation"
import { DbError } from "../../../../utils/types"

export type RequestVoucherResponse = Effect.Effect<
  { courseId: string; studentId: string },
  | DbError
  | StudentAlreadyEnrolledError
  | VoucherRequestAlreadyExist
  | VoucherRequestValidationError,
  never
>

export class RequestVoucherCommand extends Command<RequestVoucherResponse> {
  constructor(
    public readonly courseId: string,
    public readonly studentId: string,
    public readonly planId?: string,
  ) {
    super()
  }
}
