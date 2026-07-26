import { DomainEvent } from "../../../shared/domain/domain-event"

export class EnrollmentRejectedEvent extends DomainEvent {
  constructor(
    readonly studentId: string,
    readonly courseId: string,
    readonly subscriptionId: string,
    readonly reason: string,
  ) {
    super(subscriptionId, "EnrollmentRejected", {
      courseId,
      reason,
      studentId,
      subscriptionId,
    })
  }
}
