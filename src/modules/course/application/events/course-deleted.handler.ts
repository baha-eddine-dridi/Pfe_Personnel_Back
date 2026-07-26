import { Logger } from "@nestjs/common"
import { EventsHandler, IEventHandler } from "@nestjs/cqrs"

import { CourseDeletedEvent } from "../../../../domain/course/events/course.events"

@EventsHandler(CourseDeletedEvent)
export class CourseDeletedHandler implements IEventHandler<CourseDeletedEvent> {
  private readonly logger = new Logger(CourseDeletedHandler.name)

  handle(event: CourseDeletedEvent): void {
    this.logger.log(`Course deleted: ${event.courseId}`)
    // Future: notify enrolled students, cancel pending subscriptions
  }
}
