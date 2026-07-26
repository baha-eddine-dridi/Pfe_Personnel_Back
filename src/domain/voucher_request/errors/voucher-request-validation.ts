import { Data } from "effect"

export class VoucherRequestValidationError extends Data.TaggedError(
  "VoucherRequestValidationError",
)<{
  readonly failures: Readonly<Record<string, string>>
}> {}
