import { DomainEvent } from "../../../shared/domain/domain-event"

export class QuizCompletedEvent extends DomainEvent {
  constructor(
    readonly cohortId: string,
    readonly courseId: string,
    readonly lessonId: string,
    readonly studentId: string,
    readonly score: number,
    readonly totalQuestions: number,
  ) {
    super(lessonId, "QuizCompleted", {
      cohortId,
      courseId,
      lessonId,
      score,
      studentId,
      totalQuestions,
    })
  }
}
