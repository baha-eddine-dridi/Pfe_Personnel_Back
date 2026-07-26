import { Data } from "effect"

export class QuizAnswerDetailsValidationError extends Data.TaggedError(
  "QuizAnswerDetailsValidationError",
)<{
  readonly failures: Readonly<Record<string, string>>
}> {}
