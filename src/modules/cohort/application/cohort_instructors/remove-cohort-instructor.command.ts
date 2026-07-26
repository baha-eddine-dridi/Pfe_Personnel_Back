export class RemoveCohortInstructorCommand {
  constructor(
    public readonly cohortId: string,
    public readonly userId: string,
  ) {}
}
