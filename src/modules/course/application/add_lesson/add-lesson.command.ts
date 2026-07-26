export class AddLessonCommand {
  constructor(
    public readonly moduleId: string,
    public readonly title: string,
    public readonly contentURL: string,
    public readonly nextLessonId?: string,
    public readonly previousLessonId?: string,
  ) {}
}
