import { Data } from "effect"

export class CourseDetailsValidationError extends Data.TaggedError(
  "CourseDetailsValidationError",
)<{
  readonly failures: Readonly<Record<string, string>>
}> {}
