import { DomainEvent } from "../../../shared/domain/domain-event"

export class EnrollmentModuleCompletedEvent extends DomainEvent {
  constructor(
    readonly enrollmentId: string,
    readonly moduleId: string,
  ) {
    super(enrollmentId, "EnrollmentModuleCompleted", { enrollmentId, moduleId })
  }
}
