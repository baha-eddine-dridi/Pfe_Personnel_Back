export class CreateBankTransferCommand {
  constructor(
    public readonly studentId: string,
    public readonly courseId: string,
    public readonly bankTransferDocumentURL: string,
    public readonly planId?: string,
  ) {}
}
