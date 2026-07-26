import { Data } from "effect"

export class LessonAlreadyCompleted extends Data.TaggedError(
  "LessonAlreadyCompleted",
) {}
