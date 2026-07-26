import { DomainEvent } from "../../../shared/domain/domain-event"

export class EnrollmentLessonCompletedEvent extends DomainEvent {
  constructor(
    readonly enrollmentId: string,
    readonly lessonId: string,
    readonly moduleId: string,
    readonly gainedScore: number,
  ) {
    super(enrollmentId, "EnrollmentLessonCompleted", {
      enrollmentId,
      gainedScore,
      lessonId,
      moduleId,
    })
  }
}
