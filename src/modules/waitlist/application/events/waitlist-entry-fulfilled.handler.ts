import { Logger } from "@nestjs/common"
import { EventsHandler, IEventHandler } from "@nestjs/cqrs"

import { WaitlistEntryFulfilledEvent } from "../../../../domain/waitlist/events/waitlist.events"

@EventsHandler(WaitlistEntryFulfilledEvent)
export class WaitlistEntryFulfilledHandler implements IEventHandler<WaitlistEntryFulfilledEvent> {
  private readonly logger = new Logger(WaitlistEntryFulfilledHandler.name)

  handle(event: WaitlistEntryFulfilledEvent): void {
    this.logger.log(`Waitlist entry fulfilled: ${event.waitlistEntryId}`)
    // Future: send "you've been enrolled" notification email
  }
}
