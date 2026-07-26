import { Data } from "effect"

export class InvitationExpiredError extends Data.TaggedError(
  "InvitationExpiredError",
) {}
