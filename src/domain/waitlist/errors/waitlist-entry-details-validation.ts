import { Data } from "effect"

export class WaitlistEntryDetailsValidationError extends Data.TaggedError(
  "WaitlistEntryDetailsValidationError",
)<{
  readonly failures: Readonly<Record<string, string>>
}> {}
