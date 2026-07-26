export class ListJoinedCohortInstructorsQuery {
  constructor(
    public readonly studentId: string,
    public readonly cohortId: string,
  ) {}
}
