import { Data } from "effect"

export class UserDetailsValidationError extends Data.TaggedError(
  "UserDetailsValidationError",
)<{
  readonly failures: Readonly<Record<string, string>>
}> {}
