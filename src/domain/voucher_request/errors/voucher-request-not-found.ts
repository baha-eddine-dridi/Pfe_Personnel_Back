import { Data } from "effect"

export class VoucherRequestNotFoundError extends Data.TaggedError(
  "VoucherRequestNotFoundError",
)<{
  readonly voucherRequestId: string
}> {}
