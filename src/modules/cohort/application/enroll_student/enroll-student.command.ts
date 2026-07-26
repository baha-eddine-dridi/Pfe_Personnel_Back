export class EnrollStudentCommand {
  constructor(
    public readonly cohortId: string,
    public readonly studentId: string,
    public readonly subscriptionId: string,
  ) {}
}
