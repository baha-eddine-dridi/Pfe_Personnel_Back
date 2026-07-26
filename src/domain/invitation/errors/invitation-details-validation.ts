import { Data } from "effect"

export class InvitationDetailsValidationError extends Data.TaggedError(
  "InvitationDetailsValidationError",
)<{
  readonly failures: Readonly<Record<string, string>>
}> {}
