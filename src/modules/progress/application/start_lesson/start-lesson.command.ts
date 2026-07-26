export class StartLessonCommand {
  constructor(
    public readonly studentId: string,
    public readonly lessonId: string,
    public readonly cohortId: string,
    public readonly courseId: string,
  ) {}
}
