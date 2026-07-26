import { Logger } from "@nestjs/common"
import { EventsHandler, IEventHandler } from "@nestjs/cqrs"
import { InjectModel } from "@nestjs/mongoose"
import { CohortInstructor } from "database/mongodb/models/cohort-instructor"
import { Enrollment } from "database/mongodb/models/enrollment"
import { FollowUpSession } from "database/mongodb/models/follow-up-session"
import { User } from "database/mongodb/models/user"
import { Model, Types } from "mongoose"

import {
  InstructorAssignedToCohortEvent,
  InstructorRemovedFromCohortEvent,
  StudentRemovedFromCohortEvent,
} from "../../../../domain/cohort/events/cohort.events"
import { StudentEnrolledEvent } from "../../../../domain/enrollment/events/enrollment.events"
import { GoogleCalendarService } from "../../../google-calendar/google-calendar.service"

/**
 * Shared logic: when the cohort attendee list changes (student enrolled/removed,
 * instructor assigned/removed), sync all future follow-up session Google Calendar
 * events to reflect the current attendee list.
 */
async function syncCohortAttendeesToFutureSessions(
  cohortId: string,
  enrollmentModel: Model<Enrollment>,
  cohortInstructorModel: Model<CohortInstructor>,
  sessionModel: Model<FollowUpSession>,
  userModel: Model<User>,
  googleCalendar: GoogleCalendarService,
  logger: Logger,
): Promise<void> {
  // 1. Get all sessions with a calendarEventId for this cohort (including past/completed)
  // So that when navigating Google Calendar history, attendees are always accurate
  logger.log(
    `Looking for all sessions with calendar events: cohort=${cohortId}`,
  )

  const futureSessions = await sessionModel
    .find({
      calendarEventId: { $exists: true, $ne: null },
      cohort: new Types.ObjectId(cohortId),
      deletedAt: { $exists: false },
    } as any)
    .select("calendarEventId scheduledAt")
    .lean()
    .exec()

  if (futureSessions.length === 0) {
    logger.log(`No calendar events to update for cohort ${cohortId}`)
    return
  }

  // 2. Get current attendee emails (students + instructors)
  const enrollments = await enrollmentModel
    .find({
      cohort: new Types.ObjectId(cohortId),
      deletedAt: { $exists: false },
    } as any)
    .select("student")
    .lean()
    .exec()

  const instructors = await cohortInstructorModel
    .find({
      cohort: new Types.ObjectId(cohortId),
      deletedAt: { $exists: false },
    } as any)
    .select("instructor")
    .lean()
    .exec()

  const allIds = [
    ...enrollments.map((e: any) => e.student),
    ...instructors.map((i: any) => i.instructor),
  ]

  let emails: string[] = []
  if (allIds.length > 0) {
    const users = await userModel
      .find({ _id: { $in: allIds } })
      .select("email")
      .lean()
      .exec()
    emails = users.map((u: any) => u.email).filter(Boolean)
  }

  // 3. Patch each future event with the full attendee list
  for (const session of futureSessions) {
    const eventId = (session as any).calendarEventId as string
    try {
      await googleCalendar.updateAttendees(eventId, emails)
    } catch (error) {
      logger.error(
        `Failed to update attendees for calendar event ${eventId}`,
        error,
      )
    }
  }

  logger.log(
    `Synced ${emails.length} attendees to ${futureSessions.length} future event(s) for cohort ${cohortId}`,
  )
}

// --- Student Enrolled ---

@EventsHandler(StudentEnrolledEvent)
export class CalendarStudentEnrolledHandler implements IEventHandler<StudentEnrolledEvent> {
  private readonly logger = new Logger(CalendarStudentEnrolledHandler.name)

  constructor(
    @InjectModel(Enrollment.name)
    private readonly enrollmentModel: Model<Enrollment>,
    @InjectModel(CohortInstructor.name)
    private readonly cohortInstructorModel: Model<CohortInstructor>,
    @InjectModel(FollowUpSession.name)
    private readonly sessionModel: Model<FollowUpSession>,
    @InjectModel(User.name) private readonly userModel: Model<User>,
    private readonly googleCalendar: GoogleCalendarService,
  ) {}

  handle(event: StudentEnrolledEvent): void {
    this.logger.log(
      `Student enrolled in cohort ${event.cohortId}, syncing calendar attendees`,
    )
    void syncCohortAttendeesToFutureSessions(
      event.cohortId,
      this.enrollmentModel,
      this.cohortInstructorModel,
      this.sessionModel,
      this.userModel,
      this.googleCalendar,
      this.logger,
    ).catch((err) =>
      this.logger.error("Calendar sync failed after student enrolled", err),
    )
  }
}

// --- Student Removed ---

@EventsHandler(StudentRemovedFromCohortEvent)
export class CalendarStudentRemovedHandler implements IEventHandler<StudentRemovedFromCohortEvent> {
  private readonly logger = new Logger(CalendarStudentRemovedHandler.name)

  constructor(
    @InjectModel(Enrollment.name)
    private readonly enrollmentModel: Model<Enrollment>,
    @InjectModel(CohortInstructor.name)
    private readonly cohortInstructorModel: Model<CohortInstructor>,
    @InjectModel(FollowUpSession.name)
    private readonly sessionModel: Model<FollowUpSession>,
    @InjectModel(User.name) private readonly userModel: Model<User>,
    private readonly googleCalendar: GoogleCalendarService,
  ) {}

  handle(event: StudentRemovedFromCohortEvent): void {
    this.logger.log(
      `Student removed from cohort ${event.cohortId}, syncing calendar attendees`,
    )
    void syncCohortAttendeesToFutureSessions(
      event.cohortId,
      this.enrollmentModel,
      this.cohortInstructorModel,
      this.sessionModel,
      this.userModel,
      this.googleCalendar,
      this.logger,
    ).catch((err) =>
      this.logger.error("Calendar sync failed after student removed", err),
    )
  }
}

// --- Instructor Assigned ---

@EventsHandler(InstructorAssignedToCohortEvent)
export class CalendarInstructorAssignedHandler implements IEventHandler<InstructorAssignedToCohortEvent> {
  private readonly logger = new Logger(CalendarInstructorAssignedHandler.name)

  constructor(
    @InjectModel(Enrollment.name)
    private readonly enrollmentModel: Model<Enrollment>,
    @InjectModel(CohortInstructor.name)
    private readonly cohortInstructorModel: Model<CohortInstructor>,
    @InjectModel(FollowUpSession.name)
    private readonly sessionModel: Model<FollowUpSession>,
    @InjectModel(User.name) private readonly userModel: Model<User>,
    private readonly googleCalendar: GoogleCalendarService,
  ) {}

  handle(event: InstructorAssignedToCohortEvent): void {
    this.logger.log(
      `Instructor assigned to cohort ${event.cohortId}, syncing calendar attendees`,
    )
    void syncCohortAttendeesToFutureSessions(
      event.cohortId,
      this.enrollmentModel,
      this.cohortInstructorModel,
      this.sessionModel,
      this.userModel,
      this.googleCalendar,
      this.logger,
    ).catch((err) =>
      this.logger.error("Calendar sync failed after instructor assigned", err),
    )
  }
}

// --- Instructor Removed ---

@EventsHandler(InstructorRemovedFromCohortEvent)
export class CalendarInstructorRemovedHandler implements IEventHandler<InstructorRemovedFromCohortEvent> {
  private readonly logger = new Logger(CalendarInstructorRemovedHandler.name)

  constructor(
    @InjectModel(Enrollment.name)
    private readonly enrollmentModel: Model<Enrollment>,
    @InjectModel(CohortInstructor.name)
    private readonly cohortInstructorModel: Model<CohortInstructor>,
    @InjectModel(FollowUpSession.name)
    private readonly sessionModel: Model<FollowUpSession>,
    @InjectModel(User.name) private readonly userModel: Model<User>,
    private readonly googleCalendar: GoogleCalendarService,
  ) {}

  handle(event: InstructorRemovedFromCohortEvent): void {
    this.logger.log(
      `Instructor removed from cohort ${event.cohortId}, syncing calendar attendees`,
    )
    void syncCohortAttendeesToFutureSessions(
      event.cohortId,
      this.enrollmentModel,
      this.cohortInstructorModel,
      this.sessionModel,
      this.userModel,
      this.googleCalendar,
      this.logger,
    ).catch((err) =>
      this.logger.error("Calendar sync failed after instructor removed", err),
    )
  }
}
