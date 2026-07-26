import { Logger } from "@nestjs/common"
import { EventsHandler, IEventHandler } from "@nestjs/cqrs"

import { QuizQuestionUpdatedEvent } from "../../../../domain/quiz/events/quiz.events"

@EventsHandler(QuizQuestionUpdatedEvent)
export class QuizQuestionUpdatedHandler implements IEventHandler<QuizQuestionUpdatedEvent> {
  private readonly logger = new Logger(QuizQuestionUpdatedHandler.name)

  handle(event: QuizQuestionUpdatedEvent): void {
    this.logger.log(
      `Quiz question updated: ${event.quizQuestionId} in lesson ${event.lessonId}`,
    )
  }
}
