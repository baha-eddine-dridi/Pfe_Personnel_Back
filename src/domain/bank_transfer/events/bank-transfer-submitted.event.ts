import { DomainEvent } from "../../../shared/domain/domain-event"

export class BankTransferSubmittedEvent extends DomainEvent {
  constructor(readonly bankTransferId: string) {
    super(bankTransferId, "BankTransferSubmitted", { bankTransferId })
  }
}
