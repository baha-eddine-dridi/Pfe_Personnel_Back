import { Data } from "effect"

export class PreviousLessonNotCompletedError extends Data.TaggedError(
  "PreviousLessonNotCompletedError",
)<{
  readonly lessonId: string
  readonly previousLessonId: string
  readonly studentId: string
}> {}
