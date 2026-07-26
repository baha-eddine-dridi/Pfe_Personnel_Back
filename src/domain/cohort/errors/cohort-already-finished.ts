import { Data } from "effect"

export class CohortAlreadyFinishedError extends Data.TaggedError(
  "CohortAlreadyFinishedError",
) {}
