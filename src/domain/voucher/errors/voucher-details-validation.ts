import { Data } from "effect"

export class VoucherDetailsValidationError extends Data.TaggedError(
  "VoucherDetailsValidationError",
)<{
  readonly failures: Readonly<Record<string, string>>
}> {}
