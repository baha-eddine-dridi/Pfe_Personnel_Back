export class ChangeModulePositionCommand {
  constructor(
    public readonly moduleId: string,
    public readonly targetIndex: number,
  ) {}
}
