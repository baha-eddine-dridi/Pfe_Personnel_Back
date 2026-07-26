import { Data } from "effect"

export class InvitationAlreadyAcceptedError extends Data.TaggedError(
  "InvitationAlreadyAcceptedError",
) {}
