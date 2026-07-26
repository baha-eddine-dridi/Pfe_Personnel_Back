export class GetQuizAnswersByLessonQuery {
  constructor(
    public readonly lessonId: string,
    public readonly studentId: string,
  ) {}
}
