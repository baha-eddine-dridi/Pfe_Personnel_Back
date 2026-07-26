import { Data } from "effect"

export class CohortNotFoundError extends Data.TaggedError(
  "CohortNotFoundError",
)<{
  readonly cohortId: string
}> {}
