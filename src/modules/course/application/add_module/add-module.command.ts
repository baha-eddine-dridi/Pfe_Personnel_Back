export class AddModuleCommand {
  constructor(
    public readonly courseId: string,
    public readonly title: string,
    public readonly nextModuleId?: string,
    public readonly previousModuleId?: string,
  ) {}
}
