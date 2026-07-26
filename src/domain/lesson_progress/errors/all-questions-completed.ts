import { Data } from "effect"

export class AllQuestionsCompleted extends Data.TaggedError(
  "AllQuestionsCompleted",
) {}
