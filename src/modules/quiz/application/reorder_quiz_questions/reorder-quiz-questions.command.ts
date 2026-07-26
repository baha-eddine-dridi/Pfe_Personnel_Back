export class ReorderQuizQuestionsCommand {
  constructor(
    public readonly lessonId: string,
    public readonly questionIds: string[],
  ) {}
}
