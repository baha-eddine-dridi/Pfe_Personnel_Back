import { Logger } from "@nestjs/common"
import { EventsHandler, IEventHandler } from "@nestjs/cqrs"

import { ModuleReorderedEvent } from "../../../../domain/course/events/course.events"

@EventsHandler(ModuleReorderedEvent)
export class ModuleReorderedHandler implements IEventHandler<ModuleReorderedEvent> {
  private readonly logger = new Logger(ModuleReorderedHandler.name)

  handle(event: ModuleReorderedEvent): void {
    this.logger.log(
      `Module reordered: ${event.moduleId} in course ${event.courseId}`,
    )
  }
}
