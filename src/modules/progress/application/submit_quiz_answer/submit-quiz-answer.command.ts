export class SubmitQuizAnswerCommand {
  constructor(
    public readonly studentId: string,
    public readonly lessonId: string,
    public readonly questionId: string,
    public readonly answer: string,
  ) {}
}
