import { DomainEvent } from "../../../shared/domain/domain-event"

export class VoucherGeneratedEvent extends DomainEvent {
  constructor(
    readonly voucherId: string,
    readonly voucherRequestId: string,
    readonly studentId: string,
    readonly code: string,
  ) {
    super(voucherId, "VoucherGenerated", {
      code,
      studentId,
      voucherId,
      voucherRequestId,
    })
  }
}
