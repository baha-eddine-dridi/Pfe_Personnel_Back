export class UpdateLessonCommand {
  constructor(
    public readonly lessonId: string,
    public readonly title?: string,
    public readonly contentURL?: string,
  ) {}
}
