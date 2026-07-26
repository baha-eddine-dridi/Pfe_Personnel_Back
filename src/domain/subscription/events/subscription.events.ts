import { DomainEvent } from "../../../shared/domain/domain-event"

export class SubscriptionActivatedEvent extends DomainEvent {
  constructor(
    readonly subscriptionId: string,
    readonly userId: string,
    readonly cohortId: string,
  ) {
    super(subscriptionId, "SubscriptionActivated", {
      cohortId,
      subscriptionId,
      userId,
    })
  }
}
