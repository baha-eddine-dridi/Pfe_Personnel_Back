export class ReviewBankTransferCommand {
  constructor(
    public readonly bankTransferRequestId: string,
    public readonly decision: "approved" | "rejected",
  ) {}
}
