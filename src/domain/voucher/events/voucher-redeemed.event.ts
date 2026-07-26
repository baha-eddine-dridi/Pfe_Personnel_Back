import { DomainEvent } from "../../../shared/domain/domain-event"

export class VoucherRedeemedEvent extends DomainEvent {
  constructor(
    readonly voucherId: string,
    readonly studentId: string,
    readonly courseId: string,
  ) {
    super(voucherId, "VoucherRedeemed", {
      courseId,
      studentId,
      voucherId,
    })
  }
}
