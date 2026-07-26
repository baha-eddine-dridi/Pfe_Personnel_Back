import { DomainEvent } from "../../../shared/domain/domain-event"

export class FollowUpAttendanceMarkedEvent extends DomainEvent {
  constructor(
    readonly recordId: string,
    readonly sessionId: string,
    readonly studentId: string,
    readonly status: "absent" | "present",
  ) {
    super(recordId, "FollowUpAttendanceMarked", {
      recordId,
      sessionId,
      status,
      studentId,
    })
  }
}
