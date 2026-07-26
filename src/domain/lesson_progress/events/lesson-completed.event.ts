import { DomainEvent } from "../../../shared/domain/domain-event"

export class LessonCompletedEvent extends DomainEvent {
  constructor(
    readonly cohortId: string,
    readonly courseId: string,
    readonly lessonId: string,
    readonly studentId: string,
  ) {
    super(lessonId, "LessonCompleted", {
      cohortId,
      courseId,
      lessonId,
      studentId,
    })
  }
}
