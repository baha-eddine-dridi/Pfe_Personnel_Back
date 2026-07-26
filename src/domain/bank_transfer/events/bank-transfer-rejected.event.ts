import { DomainEvent } from "../../../shared/domain/domain-event"

export class BankTransferRejectedEvent extends DomainEvent {
  constructor(readonly bankTransferId: string) {
    super(bankTransferId, "BankTransferRejected", { bankTransferId })
  }
}
