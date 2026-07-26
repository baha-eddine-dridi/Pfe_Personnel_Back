import { Data } from "effect"

export class CourseModuleDetailsValidationError extends Data.TaggedError(
  "CourseModuleDetailsValidationError",
)<{
  readonly failures: Readonly<Record<string, string>>
}> {}
