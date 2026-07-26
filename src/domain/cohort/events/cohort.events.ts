import { DomainEvent } from "../../../shared/domain/domain-event"

export class CohortCompletedEvent extends DomainEvent {
  constructor(
    readonly cohortId: string,
    readonly courseId: string,
  ) {
    super(cohortId, "CohortCompleted", { cohortId, courseId })
  }
}

/**
 * Emitted when a new cohort is created.
 * Triggers auto-enrollment of waitlisted students for the cohort's course.
 */
export class CohortCreatedEvent extends DomainEvent {
  constructor(
    readonly cohortId: string,
    readonly courseId: string,
  ) {
    super(cohortId, "CohortCreated", { cohortId, courseId })
  }
}

export class InstructorAssignedToCohortEvent extends DomainEvent {
  constructor(
    readonly cohortId: string,
    readonly instructorId: string,
  ) {
    super(cohortId, "InstructorAssignedToCohort", { cohortId, instructorId })
  }
}

export class InstructorRemovedFromCohortEvent extends DomainEvent {
  constructor(
    readonly cohortId: string,
    readonly instructorId: string,
  ) {
    super(cohortId, "InstructorRemovedFromCohort", { cohortId, instructorId })
  }
}

export class StudentRemovedFromCohortEvent extends DomainEvent {
  constructor(
    readonly cohortId: string,
    readonly studentId: string,
    readonly enrollmentId: string,
  ) {
    super(cohortId, "StudentRemovedFromCohort", {
      cohortId,
      enrollmentId,
      studentId,
    })
  }
}
