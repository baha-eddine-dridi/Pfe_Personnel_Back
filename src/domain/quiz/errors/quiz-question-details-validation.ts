import { Data } from "effect"

export class QuizQuestionDetailsValidationError extends Data.TaggedError(
  "QuizQuestionDetailsValidationError",
)<{
  readonly failures: Readonly<Record<string, string>>
}> {}
