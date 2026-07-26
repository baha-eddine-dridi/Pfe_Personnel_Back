export class UpdateFollowUpCommand {
  constructor(
    public readonly sessionId: string,
    public readonly title?: string,
    public readonly meetingLink?: null | string,
    public readonly modulePrerequisiteId?: null | string,
  ) {}
}
