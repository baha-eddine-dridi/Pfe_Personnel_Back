import { Data } from "effect"

export class InvalidCohortDateRangeError extends Data.TaggedError(
  "InvalidCohortDateRangeError",
) {}
