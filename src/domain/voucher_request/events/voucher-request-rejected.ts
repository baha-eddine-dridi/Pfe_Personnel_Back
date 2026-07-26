import { DomainEvent } from "../../../shared/domain/domain-event"

export class VoucherRequestRejectedEvent extends DomainEvent {
  constructor(readonly voucherRequestId: string) {
    super(voucherRequestId, "VoucherRequestRejected", {
      voucherRequestId,
    })
  }
}
