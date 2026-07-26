import { DomainEvent } from "../../../shared/domain/domain-event"

export class VoucherRequestApprovedEvent extends DomainEvent {
  constructor(readonly voucherRequestId: string) {
    super(voucherRequestId, "VoucherRequestApproved", {
      voucherRequestId,
    })
  }
}
