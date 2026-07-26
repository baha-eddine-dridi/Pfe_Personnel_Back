export class CheckSubscriptionEligibilityQuery {
  constructor(
    public readonly studentId: string,
    public readonly courseId: string,
  ) {}
}
