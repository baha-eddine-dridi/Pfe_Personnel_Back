export class GetAffectedCohortInstructorQuery {
  constructor(
    public readonly instructorId: string,
    public readonly cohortId: string,
    public readonly userId: string,
  ) {}
}
