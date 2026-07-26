import { Data } from "effect"

export class WaitlistEntryNotFoundError extends Data.TaggedError(
  "WaitlistEntryNotFoundError",
)<{
  readonly waitlistEntryId: string
}> {}
