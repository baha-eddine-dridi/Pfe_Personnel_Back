import { Data } from "effect"

export class BankTransferDetailsValidationError extends Data.TaggedError(
  "BankTransferDetailsValidationError",
)<{
  readonly failures: Readonly<Record<string, string>>
}> {}
