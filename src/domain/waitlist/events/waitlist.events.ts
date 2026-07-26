import { DomainEvent } from "../../../shared/domain/domain-event"

export class WaitlistEntryFulfilledEvent extends DomainEvent {
  constructor(readonly waitlistEntryId: string) {
    super(waitlistEntryId, "WaitlistEntryFulfilled", { waitlistEntryId })
  }
}
