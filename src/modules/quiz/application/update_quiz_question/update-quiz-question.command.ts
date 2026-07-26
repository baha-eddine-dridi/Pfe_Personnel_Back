export class UpdateQuizQuestionCommand {
  constructor(
    public readonly quizQuestionId: string,
    public readonly question?: string,
    public readonly options?: string[],
    public readonly idealOptions?: number[],
    public readonly score?: number,
  ) {}
}
