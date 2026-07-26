import { Data } from "effect"

export class FollowUpSessionAlreadyCancelledError extends Data.TaggedError(
  "FollowUpSessionAlreadyCancelledError",
)<{
  readonly sessionId: string
}> {}
