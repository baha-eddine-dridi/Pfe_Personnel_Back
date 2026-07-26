export class JoinFollowUpCommand {
  constructor(
    public readonly sessionId: string,
    public readonly userId: string,
  ) {}
}
