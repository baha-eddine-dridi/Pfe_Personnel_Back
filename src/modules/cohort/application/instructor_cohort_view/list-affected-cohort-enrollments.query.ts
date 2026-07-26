export class ListAffectedCohortEnrollmentsQuery {
  constructor(
    public readonly instructorId: string,
    public readonly cohortId: string,
  ) {}
}
