export class GetWaitlistQuery {
  constructor(
    public readonly courseId?: string,
    public readonly studentId?: string,
  ) {}
}
