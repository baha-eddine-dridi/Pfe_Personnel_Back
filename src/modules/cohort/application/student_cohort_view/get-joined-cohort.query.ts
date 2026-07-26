export class GetJoinedCohortQuery {
  constructor(
    public readonly studentId: string,
    public readonly cohortId: string,
  ) {}
}
