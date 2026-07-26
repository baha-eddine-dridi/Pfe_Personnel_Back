import { Logger } from "@nestjs/common"
import { EventsHandler, IEventHandler } from "@nestjs/cqrs"

import { FollowUpSessionRescheduledEvent } from "../../../../domain/follow_up_session/events/follow-up-session.events"

@EventsHandler(FollowUpSessionRescheduledEvent)
export class FollowUpSessionRescheduledHandler implements IEventHandler<FollowUpSessionRescheduledEvent> {
  private readonly logger = new Logger(FollowUpSessionRescheduledHandler.name)

  handle(event: FollowUpSessionRescheduledEvent): void {
    this.logger.log(
      `Follow-up session rescheduled: ${event.sessionId} — Google Calendar handles notifications`,
    )
    // Email reminders disabled — attendees receive Google Calendar update notifications directly
  }
}
