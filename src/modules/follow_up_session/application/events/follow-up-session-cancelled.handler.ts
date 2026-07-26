import { Logger } from "@nestjs/common"
import { EventsHandler, IEventHandler } from "@nestjs/cqrs"

import { FollowUpSessionCancelledEvent } from "../../../../domain/follow_up_session/events/follow-up-session.events"

@EventsHandler(FollowUpSessionCancelledEvent)
export class FollowUpSessionCancelledHandler implements IEventHandler<FollowUpSessionCancelledEvent> {
  private readonly logger = new Logger(FollowUpSessionCancelledHandler.name)

  handle(event: FollowUpSessionCancelledEvent): void {
    this.logger.log(
      `Follow-up session cancelled: ${event.sessionId} — Google Calendar event already deleted by CancelFollowUpHandler`,
    )
  }
}
