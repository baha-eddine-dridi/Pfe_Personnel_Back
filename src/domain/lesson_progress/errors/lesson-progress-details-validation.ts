import { Data } from "effect"

export class LessonProgressDetailsValidationError extends Data.TaggedError(
  "LessonProgressDetailsValidationError",
)<{
  readonly failures: Readonly<Record<string, string>>
}> {}
