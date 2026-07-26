import { Logger } from "@nestjs/common"
import { EventsHandler, IEventHandler } from "@nestjs/cqrs"

import { BankTransferSubmittedEvent } from "../../../../domain/bank_transfer/events/bank-transfer-submitted.event"

@EventsHandler(BankTransferSubmittedEvent)
export class BankTransferSubmittedHandler implements IEventHandler<BankTransferSubmittedEvent> {
  private readonly logger = new Logger(BankTransferSubmittedHandler.name)

  handle(event: BankTransferSubmittedEvent): void {
    this.logger.log(`Bank transfer submitted: ${event.bankTransferId}`)
  }
}
