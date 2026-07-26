import { Logger } from "@nestjs/common"
import { EventsHandler, IEventHandler } from "@nestjs/cqrs"

import { LessonReorderedEvent } from "../../../../domain/course/events/course.events"

@EventsHandler(LessonReorderedEvent)
export class LessonReorderedHandler implements IEventHandler<LessonReorderedEvent> {
  private readonly logger = new Logger(LessonReorderedHandler.name)

  handle(event: LessonReorderedEvent): void {
    this.logger.log(
      `Lesson reordered: ${event.lessonId} in module ${event.moduleId}`,
    )
  }
}
