import { Data } from "effect"

export class InstructorAlreadyAssignedError extends Data.TaggedError(
  "InstructorAlreadyAssignedError",
)<{
  readonly cohortId: string
  readonly instructorId: string
}> {}
