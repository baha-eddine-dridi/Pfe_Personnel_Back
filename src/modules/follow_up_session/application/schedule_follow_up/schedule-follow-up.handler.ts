import { Inject, Logger } from "@nestjs/common"
import { CommandHandler, ICommandHandler } from "@nestjs/cqrs"
import { InjectModel } from "@nestjs/mongoose"
import { CohortInstructor } from "database/mongodb/models/cohort-instructor"
import { Enrollment } from "database/mongodb/models/enrollment"
import { FollowUpSession as FollowUpSessionDocument } from "database/mongodb/models/follow-up-session"
import { User } from "database/mongodb/models/user"
import { Effect } from "effect"
import { Model, Types } from "mongoose"
import { Repositories } from "src/utils/constants"

import { FollowUpSession } from "../../../../domain/follow_up_session/follow-up-session"
import type { FollowUpSessionRepository } from "../../../../infrastructure/follow_up_session/follow-up-session.repository"
import { GoogleCalendarService } from "../../../google-calendar/google-calendar.service"
import { ScheduleFollowUpCommand } from "./schedule-follow-up.command"

@CommandHandler(ScheduleFollowUpCommand)
export class ScheduleFollowUpHandler implements ICommandHandler<ScheduleFollowUpCommand> {
  private readonly logger = new Logger(ScheduleFollowUpHandler.name)

  constructor(
    @Inject(Repositories.FOLLOW_UP_SESSION)
    private readonly sessionRepository: FollowUpSessionRepository,
    private readonly googleCalendar: GoogleCalendarService,
    @InjectModel(Enrollment.name)
    private readonly enrollmentModel: Model<Enrollment>,
    @InjectModel(CohortInstructor.name)
    private readonly cohortInstructorModel: Model<CohortInstructor>,
    @InjectModel(User.name)
    private readonly userModel: Model<User>,
    @InjectModel(FollowUpSessionDocument.name)
    private readonly followUpSessionModel: Model<FollowUpSessionDocument>,
  ) {}

  async execute(command: ScheduleFollowUpCommand) {
    const self = this

    return Effect.gen(function* (_) {
      // 1. Save to DB first (DB = source of truth)
      const session = yield* _(
        FollowUpSession.schedule({
          cohortId: command.cohortId,
          endAt: command.endAt,
          id: new Types.ObjectId().toString(),
          modulePrerequisiteId: command.modulePrerequisiteId,
          scheduledAt: command.scheduledAt,
          title: command.title,
        }),
      )

      yield* _(self.sessionRepository.save(session))

      // 2. Fetch all cohort attendees (students + instructors)
      const attendeeEmails = yield* _(
        Effect.tryPromise({
          catch: (err) => {
            self.logger.error("Failed to fetch cohort attendees", err)
            return err
          },
          try: () => self.getCohortAttendeeEmails(command.cohortId),
        }),
      )

      // 3. Create Google Calendar event with all attendees
      const defaultEnd = new Date(
        command.scheduledAt.getTime() + 60 * 60 * 1000,
      )
      const endAt =
        command.endAt && command.endAt > command.scheduledAt
          ? command.endAt
          : defaultEnd
      let meetingLink: string | undefined
      let calendarEventId: string | undefined

      const calendarResult = yield* _(
        Effect.tryPromise({
          catch: (error) => {
            self.logger.error(
              "Failed to create Google Calendar event, proceeding without Meet link",
              error,
            )
            return error
          },
          try: () =>
            self.googleCalendar.createEvent({
              attendees: attendeeEmails,
              end: endAt,
              start: command.scheduledAt,
              summary: command.title,
            }),
        }).pipe(
          Effect.map(
            (event) => event as { eventId?: string; meetingLink?: string },
          ),
          Effect.catchAll(() => Effect.succeed(undefined)),
        ),
      )

      if (calendarResult) {
        meetingLink = calendarResult.meetingLink
        calendarEventId = calendarResult.eventId
      }

      // 4. Update session with calendarEventId + meetingLink if GCal succeeded
      if (calendarEventId || meetingLink) {
        yield* _(
          Effect.tryPromise({
            catch: (err) => {
              self.logger.error("Failed to update session with GCal data", err)
              return err
            },
            try: () =>
              self.followUpSessionModel
                .updateOne(
                  { _id: new Types.ObjectId(session.id) },
                  { $set: { calendarEventId, meetingLink } },
                )
                .exec(),
          }).pipe(Effect.catchAll(() => Effect.void)),
        )
        self.logger.log(
          `Stored calendarEventId=${calendarEventId} for session ${session.id}`,
        )
      }

      const data = session.toPrimitives()
      return {
        cohortId: data.cohortId,
        endAt: data.endAt,
        meetingLink: meetingLink ?? data.meetingLink,
        modulePrerequisiteId: data.modulePrerequisiteId,
        scheduledAt: data.scheduledAt,
        sessionId: data.id,
        status: data.status,
        title: data.title,
      }
    })
  }

  private async getCohortAttendeeEmails(cohortId: string): Promise<string[]> {
    // Get enrolled student IDs
    const enrollments = await this.enrollmentModel
      .find({
        cohort: new Types.ObjectId(cohortId),
        deletedAt: { $exists: false },
      } as any)
      .select("student")
      .lean()
      .exec()

    const studentIds = enrollments.map((e: any) => e.student)

    // Get instructor IDs
    const instructors = await this.cohortInstructorModel
      .find({
        cohort: new Types.ObjectId(cohortId),
        deletedAt: { $exists: false },
      } as any)
      .select("instructor")
      .lean()
      .exec()

    const instructorIds = instructors.map((i: any) => i.instructor)

    // Get all user emails
    const allIds = [...studentIds, ...instructorIds]
    if (allIds.length === 0) return []

    const users = await this.userModel
      .find({ _id: { $in: allIds } })
      .select("email")
      .lean()
      .exec()

    return users.map((u: any) => u.email).filter(Boolean)
  }
}
