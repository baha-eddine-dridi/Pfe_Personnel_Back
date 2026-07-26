export class ListCoursesQuery {
  constructor(
    public readonly categoryId?: string,
    public readonly offset = 0,
    public readonly query?: string,
    public readonly size = 20,
    public readonly sort: -1 | 1 = 1,
    public readonly includeDrafts = false,
  ) {}
}
