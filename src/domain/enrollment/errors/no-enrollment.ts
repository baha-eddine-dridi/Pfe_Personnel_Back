import { Data } from "effect"

export class NoEnrollmentError extends Data.TaggedError("NoEnrollmentError")<{
  readonly cohortId: string
  readonly studentId: string
}> {}
