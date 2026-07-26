import { DomainEvent } from "../../../shared/domain/domain-event"

export class StudentEnrolledEvent extends DomainEvent {
  constructor(
    readonly cohortId: string,
    readonly studentId: string,
  ) {
    super(cohortId, "StudentEnrolled", { cohortId, studentId })
  }
}
