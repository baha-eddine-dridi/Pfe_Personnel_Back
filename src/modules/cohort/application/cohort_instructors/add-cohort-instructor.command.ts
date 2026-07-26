export class AddCohortInstructorCommand {
  constructor(
    public readonly cohortId: string,
    public readonly userId: string,
  ) {}
}
