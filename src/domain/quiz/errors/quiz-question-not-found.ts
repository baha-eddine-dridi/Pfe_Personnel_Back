import { Data } from "effect"

export class QuizQuestionNotFoundError extends Data.TaggedError(
  "QuizQuestionNotFoundError",
)<{
  readonly quizQuestionId: string
}> {}
