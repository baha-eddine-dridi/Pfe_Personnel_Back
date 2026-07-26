export class ExpelStudentCommand {
  constructor(
    public readonly cohortId: string,
    public readonly enrollmentId: string,
  ) {}
}
