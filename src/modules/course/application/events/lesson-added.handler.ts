import { Logger } from "@nestjs/common"
import { EventsHandler, IEventHandler } from "@nestjs/cqrs"

import { LessonAddedEvent } from "../../../../domain/course/events/course.events"

@EventsHandler(LessonAddedEvent)
export class LessonAddedHandler implements IEventHandler<LessonAddedEvent> {
  private readonly logger = new Logger(LessonAddedHandler.name)

  handle(event: LessonAddedEvent): void {
    this.logger.log(
      `Lesson added: ${event.lessonId} to module ${event.moduleId} in course ${event.courseId}`,
    )
  }
}
