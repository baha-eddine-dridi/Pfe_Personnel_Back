import { Data } from "effect"

export class StudentAlreadyEnrolledError extends Data.TaggedError(
  "StudentAlreadyEnrolledError",
)<{
  readonly courseId: string
  readonly studentId: string
}> {}
