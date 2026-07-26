import { Data } from "effect"

export class LessonAlreadyStartedError extends Data.TaggedError(
  "LessonAlreadyStartedError",
)<{
  readonly lessonId: string
  readonly studentId: string
}> {}
