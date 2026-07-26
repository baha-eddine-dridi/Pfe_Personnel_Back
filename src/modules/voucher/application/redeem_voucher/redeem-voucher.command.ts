export class RedeemVoucherCommand {
  constructor(
    public readonly voucherCode: string,
    public readonly studentId: string,
  ) {}
}
