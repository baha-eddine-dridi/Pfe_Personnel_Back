import { Data } from "effect"

export class LinkedLessonNotFoundError extends Data.TaggedError(
  "LinkedLessonNotFoundError",
)<{
  readonly lessonId: string
}> {}
