export class ListAffectedCohortInstructorsQuery {
  constructor(
    public readonly instructorId: string,
    public readonly cohortId: string,
  ) {}
}
