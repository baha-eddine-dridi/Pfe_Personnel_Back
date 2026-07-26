export class LinkLessonCommand {
  constructor(
    public readonly lessonId: string,
    public readonly nextLessonId?: string,
    public readonly previousLessonId?: string,
  ) {}
}
