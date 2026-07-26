import { Data } from "effect"

export class LessonDetailsValidationError extends Data.TaggedError(
  "LessonDetailsValidationError",
)<{
  readonly failures: Readonly<Record<string, string>>
}> {}
