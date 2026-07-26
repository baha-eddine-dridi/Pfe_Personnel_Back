export class AddToWaitlistCommand {
  constructor(
    public readonly studentId: string,
    public readonly courseId: string,
  ) {}
}
