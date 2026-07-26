import { Data } from "effect"

export class BadCohortTimestampsOrderError extends Data.TaggedError(
  "BadCohortTimestampsOrderError",
) {}
