import { Data } from "effect"

export class FollowUpSessionDetailsValidationError extends Data.TaggedError(
  "FollowUpSessionDetailsValidationError",
)<{
  readonly failures: Readonly<Record<string, string>>
}> {}
