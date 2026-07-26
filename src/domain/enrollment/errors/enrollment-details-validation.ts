import { Data } from "effect"

export class EnrollmentDetailsValidationError extends Data.TaggedError(
  "EnrollmentDetailsValidationError",
)<{
  readonly failures: Readonly<Record<string, string>>
}> {}
