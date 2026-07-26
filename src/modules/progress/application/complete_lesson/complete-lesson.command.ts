export class CompleteLessonCommand {
  constructor(
    public readonly studentId: string,
    public readonly lessonId: string,
  ) {}
}
