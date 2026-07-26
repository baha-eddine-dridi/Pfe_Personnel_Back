export class CreateQuizQuestionCommand {
  constructor(
    public readonly lessonId: string,
    public readonly question: string,
    public readonly options: string[],
    public readonly idealOptions: number[],
    public readonly score: number,
  ) {}
}
