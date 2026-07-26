import { Inject, Logger } from "@nestjs/common"
import { CommandHandler, ICommandHandler } from "@nestjs/cqrs"
import { Effect } from "effect"
import { Repositories } from "src/utils/constants"

import { FollowUpSessionNotFoundError } from "../../../../domain/follow_up_session/errors/follow-up-session-not-found"
import type { FollowUpSessionRepository } from "../../../../infrastructure/follow_up_session/follow-up-session.repository"
import { GoogleCalendarService } from "../../../google-calendar/google-calendar.service"
import { UpdateFollowUpCommand } from "./update-follow-up.command"

@CommandHandler(UpdateFollowUpCommand)
export class UpdateFollowUpHandler implements ICommandHandler<UpdateFollowUpCommand> {
  private readonly logger = new Logger(UpdateFollowUpHandler.name)

  constructor(
    @Inject(Repositories.FOLLOW_UP_SESSION)
    private readonly sessionRepository: FollowUpSessionRepository,
    private readonly googleCalendar: GoogleCalendarService,
  ) {}

  async execute(command: UpdateFollowUpCommand) {
    const self = this

    return Effect.gen(function* (_) {
      const session = yield* _(
        self.sessionRepository.findById(command.sessionId),
      )

      if (!session) {
        return yield* _(
          Effect.fail(
            new FollowUpSessionNotFoundError({ sessionId: command.sessionId }),
          ),
        )
      }

      const updated = yield* _(
        session.updateDetails({
          meetingLink: command.meetingLink,
          modulePrerequisiteId: command.modulePrerequisiteId,
          title: command.title,
        }),
      )

      yield* _(self.sessionRepository.save(updated))

      // Sync title change to Google Calendar
      const data = updated.toPrimitives()
      if (command.title && data.calendarEventId) {
        yield* _(
          Effect.tryPromise({
            catch: (error) => {
              self.logger.error(
                `Failed to sync title to Google Calendar event ${data.calendarEventId}`,
                error,
              )
              return error
            },
            try: () =>
              self.googleCalendar.updateEvent({
                eventId: data.calendarEventId!,
                summary: command.title,
              }),
          }).pipe(Effect.catchAll(() => Effect.void)),
        )
      }

      return {
        cohortId: data.cohortId,
        endAt: data.endAt,
        meetingLink: data.meetingLink,
        modulePrerequisiteId: data.modulePrerequisiteId,
        scheduledAt: data.scheduledAt,
        sessionId: data.id,
        status: data.status,
        title: data.title,
      }
    })
  }
}
