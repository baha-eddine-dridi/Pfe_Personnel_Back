import { Data } from "effect"

export class WaitlistEntryAlreadyExistsError extends Data.TaggedError(
  "WaitlistEntryAlreadyExistsError",
)<{
  readonly courseId: string
  readonly studentId: string
}> {}
