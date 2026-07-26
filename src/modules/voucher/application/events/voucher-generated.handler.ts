import { Logger } from "@nestjs/common"
import { EventsHandler, IEventHandler } from "@nestjs/cqrs"

import { VoucherGeneratedEvent } from "../../../../domain/voucher/events/voucher-generated.event"

@EventsHandler(VoucherGeneratedEvent)
export class VoucherGeneratedHandler implements IEventHandler<VoucherGeneratedEvent> {
  private readonly logger = new Logger(VoucherGeneratedHandler.name)

  handle(event: VoucherGeneratedEvent): void {
    this.logger.log(
      `Voucher generated: code ${event.code} (voucher ${event.voucherId}, request ${event.voucherRequestId})`,
    )
    // Email is now sent by VoucherRequestApprovedHandler (consolidated with approval notification)
  }
}
