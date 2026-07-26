export class UpdateCohortCommand {
  constructor(
    public readonly cohortId: string,
    public readonly name?: string,
    public readonly startDate?: Date,
    public readonly endDate?: Date,
  ) {}
}
