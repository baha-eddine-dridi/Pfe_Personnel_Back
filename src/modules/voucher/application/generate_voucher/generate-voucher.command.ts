export class GenerateVoucherCommand {
  constructor(
    public readonly courseId: string,
    public readonly studentId: string,
    public readonly planId?: string,
  ) {}
}
