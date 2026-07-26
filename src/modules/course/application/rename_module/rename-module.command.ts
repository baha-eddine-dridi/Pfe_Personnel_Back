export class RenameModuleCommand {
  constructor(
    public readonly moduleId: string,
    public readonly title: string,
  ) {}
}
