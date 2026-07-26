export class LinkModuleCommand {
  constructor(
    public readonly moduleId: string,
    public readonly nextModuleId?: string,
    public readonly previousModuleId?: string,
  ) {}
}
