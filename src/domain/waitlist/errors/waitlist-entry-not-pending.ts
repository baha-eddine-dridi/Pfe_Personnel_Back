import { Data } from "effect"

export class WaitlistEntryNotPendingError extends Data.TaggedError(
  "WaitlistEntryNotPendingError",
)<{
  readonly waitlistEntryId: string
}> {}
