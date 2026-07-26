import { Data } from "effect"

export class WaitlistEntryAlreadyFulfilledError extends Data.TaggedError(
  "WaitlistEntryAlreadyFulfilledError",
) {}
