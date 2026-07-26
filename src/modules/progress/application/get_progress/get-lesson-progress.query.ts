export class GetLessonProgressQuery {
  constructor(
    public readonly studentId: string,
    public readonly lessonId: string,
  ) {}
}
