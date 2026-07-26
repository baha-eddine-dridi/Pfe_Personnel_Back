export class GetJoinedCohortInstructorQuery {
  constructor(
    public readonly studentId: string,
    public readonly cohortId: string,
    public readonly userId: string,
  ) {}
}
