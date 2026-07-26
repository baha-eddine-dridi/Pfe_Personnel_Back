import { Data } from "effect"

export class VoucherNotFoundError extends Data.TaggedError(
  "VoucherNotFoundError",
)<{
  readonly voucherCode?: string
  readonly voucherId?: string
}> {}
