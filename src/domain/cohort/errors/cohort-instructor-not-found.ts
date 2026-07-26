import { Data } from "effect"

export class CohortInstructorNotFoundError extends Data.TaggedError(
  "CohortInstructorNotFoundError",
)<{
  readonly cohortId: string
  readonly instructorId: string
}> {}
