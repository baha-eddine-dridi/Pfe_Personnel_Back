export class ChangeLessonPositionCommand {
  constructor(
    public readonly lessonId: string,
    public readonly targetIndex: number,
  ) {}
}
