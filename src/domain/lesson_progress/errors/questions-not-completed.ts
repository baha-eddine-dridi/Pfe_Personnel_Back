import { Data } from "effect"

export class QuestionsNotCompleted extends Data.TaggedError(
  "QuestionsNotCompleted",
) {}
