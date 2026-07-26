import { DomainEvent } from "../../../shared/domain/domain-event"

export class UserRoleChangedEvent extends DomainEvent {
  constructor(
    readonly userId: string,
    readonly previousRole: string,
    readonly newRole: string,
  ) {
    super(userId, "UserRoleChanged", { newRole, previousRole, userId })
  }
}
