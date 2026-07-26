import { Data } from "effect"

export class FollowUpAccessBlockedByModulePrerequisiteError extends Data.TaggedError(
  "FollowUpAccessBlockedByModulePrerequisiteError",
)<{
  readonly modulePrerequisiteId: string
  readonly sessionId: string
  readonly studentId: string
}> {}
