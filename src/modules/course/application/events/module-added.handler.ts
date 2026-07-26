import { Logger } from "@nestjs/common"
import { EventsHandler, IEventHandler } from "@nestjs/cqrs"

import { ModuleAddedEvent } from "../../../../domain/course/events/course.events"

@EventsHandler(ModuleAddedEvent)
export class ModuleAddedHandler implements IEventHandler<ModuleAddedEvent> {
  private readonly logger = new Logger(ModuleAddedHandler.name)

  handle(event: ModuleAddedEvent): void {
    this.logger.log(
      `Module added: ${event.moduleId} to course ${event.courseId}`,
    )
  }
}
