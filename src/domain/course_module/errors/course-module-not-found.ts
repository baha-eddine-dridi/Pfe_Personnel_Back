import { Data } from "effect"

export class CourseModuleNotFound extends Data.TaggedError(
  "CourseModuleNotFound",
)<{
  readonly moduleId: string
}> {}
