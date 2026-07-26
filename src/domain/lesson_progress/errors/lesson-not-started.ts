import { Data } from "effect"

export class LessonNotStartedError extends Data.TaggedError(
  "LessonNotStartedError",
)<{
  readonly lessonId: string
  readonly studentId: string
}> {}
