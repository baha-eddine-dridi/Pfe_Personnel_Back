import { Logger } from "@nestjs/common"
import { EventsHandler, IEventHandler } from "@nestjs/cqrs"

import { CourseUpdatedEvent } from "../../../../domain/course/events/course.events"

@EventsHandler(CourseUpdatedEvent)
export class CourseUpdatedHandler implements IEventHandler<CourseUpdatedEvent> {
  private readonly logger = new Logger(CourseUpdatedHandler.name)

  handle(event: CourseUpdatedEvent): void {
    this.logger.log(`Course updated: ${event.courseId}`)
  }
}
