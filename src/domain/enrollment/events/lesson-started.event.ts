import { DomainEvent } from "../../../shared/domain/domain-event"

export class LessonStartedEvent extends DomainEvent {
  constructor(
    readonly enrollmentId: string,
    readonly lessonId: string,
    readonly moduleId: string,
  ) {
    super(enrollmentId, "LessonStarted", { enrollmentId, lessonId, moduleId })
  }
}
