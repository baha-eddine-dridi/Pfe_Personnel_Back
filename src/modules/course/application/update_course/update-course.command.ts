export class UpdateCourseCommand {
  constructor(
    public readonly courseId: string,
    public readonly title?: string,
    public readonly description?: string,
    public readonly coverUrl?: string,
    public readonly categoryId?: string,
    public readonly price?: number,
    public readonly rate?: number,
    public readonly status?: "draft" | "published",
  ) {}
}
