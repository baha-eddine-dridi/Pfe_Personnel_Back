import { Inject, Logger } from "@nestjs/common"
import { EventsHandler, IEventHandler } from "@nestjs/cqrs"
import { InjectModel } from "@nestjs/mongoose"
import { Enrollment } from "database/mongodb/models/enrollment"
import { User } from "database/mongodb/models/user"
import { Model } from "mongoose"
import { Services } from "src/utils/constants"

import { FollowUpSessionScheduledEvent } from "../../../../domain/follow_up_session/events/follow-up-session.events"
import { EmailJobProducer } from "../../../email/email-job.producer"

const REMINDER_HOURS_BEFORE = 24

@EventsHandler(FollowUpSessionScheduledEvent)
export class FollowUpSessionScheduledHandler implements IEventHandler<FollowUpSessionScheduledEvent> {
  private readonly logger = new Logger(FollowUpSessionScheduledHandler.name)

  constructor(
    @Inject(Services.EMAIL_JOB_PRODUCER)
    private readonly emailJobProducer: EmailJobProducer,
    @InjectModel(Enrollment.name)
    private readonly enrollmentModel: Model<Enrollment>,
    @InjectModel(User.name)
    private readonly userModel: Model<User>,
  ) {}

  handle(event: FollowUpSessionScheduledEvent): void {
    this.logger.log(
      `Follow-up session scheduled: ${event.sessionId} for cohort ${event.cohortId}`,
    )
    // Email reminders disabled — attendees receive Google Calendar invitations directly from OPUSLAB EDTECH
  }
}
