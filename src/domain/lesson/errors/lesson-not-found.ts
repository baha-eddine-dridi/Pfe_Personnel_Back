import { Data } from "effect"

export class LessonNotFoundError extends Data.TaggedError(
  "LessonNotFoundError",
)<{
  readonly lessonId: string
}> {}
