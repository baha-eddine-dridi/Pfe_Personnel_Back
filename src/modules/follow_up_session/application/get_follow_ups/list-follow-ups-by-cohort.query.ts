export class ListFollowUpsByCohortQuery {
  constructor(
    public readonly cohortId: string,
    public readonly limit?: number,
    public readonly offset?: number,
  ) {}
}
