import { DomainEvent } from "../../../shared/domain/domain-event"

export class UserSuspendedEvent extends DomainEvent {
  constructor(readonly userId: string) {
    super(userId, "UserSuspended", { userId })
  }
}
