import { DomainEvent } from "../../../shared/domain/domain-event"

export class QuizQuestionAddedEvent extends DomainEvent {
  constructor(
    readonly lessonId: string,
    readonly quizQuestionId: string,
  ) {
    super(quizQuestionId, "QuizQuestionAdded", { lessonId, quizQuestionId })
  }
}

export class QuizQuestionUpdatedEvent extends DomainEvent {
  constructor(
    readonly lessonId: string,
    readonly quizQuestionId: string,
  ) {
    super(quizQuestionId, "QuizQuestionUpdated", { lessonId, quizQuestionId })
  }
}
