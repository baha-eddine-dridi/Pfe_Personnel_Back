import { Logger } from "@nestjs/common"
import { EventsHandler, IEventHandler } from "@nestjs/cqrs"

import { QuizQuestionAddedEvent } from "../../../../domain/quiz/events/quiz.events"

@EventsHandler(QuizQuestionAddedEvent)
export class QuizQuestionAddedHandler implements IEventHandler<QuizQuestionAddedEvent> {
  private readonly logger = new Logger(QuizQuestionAddedHandler.name)

  handle(event: QuizQuestionAddedEvent): void {
    this.logger.log(
      `Quiz question added: ${event.quizQuestionId} to lesson ${event.lessonId}`,
    )
  }
}
