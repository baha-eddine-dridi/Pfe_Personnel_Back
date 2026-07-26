import { Logger } from "@nestjs/common"
import { EventsHandler, IEventHandler } from "@nestjs/cqrs"

import { CourseCreatedEvent } from "../../../../domain/course/events/course.events"

@EventsHandler(CourseCreatedEvent)
export class CourseCreatedHandler implements IEventHandler<CourseCreatedEvent> {
  private readonly logger = new Logger(CourseCreatedHandler.name)

  handle(event: CourseCreatedEvent): void {
    this.logger.log(`Course created: ${event.courseId}`)
  }
}
