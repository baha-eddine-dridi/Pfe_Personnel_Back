import { Data } from "effect"

export class CourseAlreadyDeleted extends Data.TaggedError(
  "CourseAlreadyDeleted",
) {}
