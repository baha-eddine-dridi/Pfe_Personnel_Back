export class ScheduleFollowUpCommand {
  constructor(
    public readonly cohortId: string,
    public readonly title: string,
    public readonly scheduledAt: Date,
    public readonly endAt?: Date,
    public readonly meetingLink?: string,
    public readonly modulePrerequisiteId?: string,
  ) {}
}
