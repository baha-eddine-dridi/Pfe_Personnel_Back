import { Logger } from "@nestjs/common"
import { EventsHandler, IEventHandler } from "@nestjs/cqrs"

import { StudentEnrolledEvent } from "../../../../domain/enrollment/events/enrollment.events"

@EventsHandler(StudentEnrolledEvent)
export class StudentEnrolledHandler implements IEventHandler<StudentEnrolledEvent> {
  private readonly logger = new Logger(StudentEnrolledHandler.name)

  handle(event: StudentEnrolledEvent): void {
    this.logger.log(
      `Student enrolled: student ${event.studentId} enrolled in cohort ${event.cohortId}`,
    )
  }
}
