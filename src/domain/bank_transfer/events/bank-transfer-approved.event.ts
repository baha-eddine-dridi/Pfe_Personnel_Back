import { DomainEvent } from "../../../shared/domain/domain-event"

export class BankTransferApprovedEvent extends DomainEvent {
  constructor(readonly bankTransferId: string) {
    super(bankTransferId, "BankTransferApproved", { bankTransferId })
  }
}
