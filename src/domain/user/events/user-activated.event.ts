import { DomainEvent } from "../../../shared/domain/domain-event"

export class UserActivatedEvent extends DomainEvent {
  constructor(readonly userId: string) {
    super(userId, "UserActivated", { userId })
  }
}
