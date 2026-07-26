import { Data } from "effect"

export class LinkedModuleNotFoundError extends Data.TaggedError(
  "LinkedModuleNotFoundError",
)<{
  readonly moduleId: string
}> {}
