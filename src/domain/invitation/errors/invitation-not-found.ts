import { Data } from "effect"

export class InvitationNotFoundError extends Data.TaggedError(
  "InvitationNotFoundError",
)<{
  readonly invitationId: string
}> {}
