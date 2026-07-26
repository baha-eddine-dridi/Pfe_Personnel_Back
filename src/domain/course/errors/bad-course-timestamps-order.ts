import { Data } from "effect"

export class BadCourseTimestampsOrderError extends Data.TaggedError(
  "BadCourseTimestampsOrderError",
) {}
