import { Data } from "effect"

export class CohortDetailsValidationError extends Data.TaggedError(
  "CohortDetailsValidationError",
)<{
  readonly failures: Readonly<Record<string, string>>
}> {}
