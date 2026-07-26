import { Data } from "effect"

export class GoogleAuthFailedError extends Data.TaggedError(
  "GoogleAuthFailedError",
) {}
