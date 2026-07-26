import { Data } from "effect"

export class FollowUpSessionNotFoundError extends Data.TaggedError(
  "FollowUpSessionNotFoundError",
)<{
  readonly sessionId: string
}> {}
