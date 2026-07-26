import { Data } from "effect"

export class ResourceAccessForbiddenError extends Data.TaggedError(
  "ResourceAccessForbiddenError",
)<{
  readonly resourceId?: string
  readonly userId?: string
}> {}
