export class MakeReplayAvailableCommand {
  constructor(
    public readonly sessionId: string,
    public readonly replayUrl: string,
  ) {}
}
