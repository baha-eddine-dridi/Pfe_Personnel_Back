import { DomainEvent } from "../../../shared/domain/domain-event"

export class ModuleCompletedEvent extends DomainEvent {
  constructor(
    readonly cohortId: string,
    readonly courseId: string,
    readonly moduleId: string,
    readonly studentId: string,
  ) {
    super(moduleId, "ModuleCompleted", {
      cohortId,
      courseId,
      moduleId,
      studentId,
    })
  }
}
