import { Data } from "effect"

export class ModuleProgressDetailsValidationError extends Data.TaggedError(
  "ModuleProgressDetailsValidationError",
)<{
  readonly failures: Readonly<Record<string, string>>
}> {}
