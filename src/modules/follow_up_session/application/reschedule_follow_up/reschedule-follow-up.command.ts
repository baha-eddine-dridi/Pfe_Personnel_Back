export class RescheduleFollowUpCommand {
  constructor(
    public readonly sessionId: string,
    public readonly newScheduledAt: Date,
    public readonly newEndAt?: Date,
  ) {}
}
