import type { CohortStatus } from "../../../../domain/cohort/cohort"

export class CreateCohortCommand {
  constructor(
    public readonly name: string,
    public readonly startDate: Date,
    public readonly endDate: Date | undefined,
    public readonly courseId: string,
    public readonly status: CohortStatus,
  ) {}
}
