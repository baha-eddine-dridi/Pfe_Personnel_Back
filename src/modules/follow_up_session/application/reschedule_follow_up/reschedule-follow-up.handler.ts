import { Inject, Logger } from "@nestjs/common"
import { CommandHandler, ICommandHandler } from "@nestjs/cqrs"
import { Effect } from "effect"
import { Repositories } from "src/utils/constants"

import { FollowUpSessionNotFoundError } from "../../../../domain/follow_up_session/errors/follow-up-session-not-found"
import type { FollowUpSessionRepository } from "../../../../infrastructure/follow_up_session/follow-up-session.repository"
import { GoogleCalendarService } from "../../../google-calendar/google-calendar.service"
import { RescheduleFollowUpCommand } from "./reschedule-follow-up.command"

@CommandHandler(RescheduleFollowUpCommand)
export class RescheduleFollowUpHandler implements ICommandHandler<RescheduleFollowUpCommand> {
  private readonly logger = new Logger(RescheduleFollowUpHandler.name)

  constructor(
    @Inject(Repositories.FOLLOW_UP_SESSION)
    private readonly sessionRepository: FollowUpSessionRepository,
    private readonly googleCalendar: GoogleCalendarService,
  ) {}

  async execute(command: RescheduleFollowUpCommand) {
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

      const calendarEventId = session.toPrimitives().calendarEventId
      const rescheduled = yield* _(
        session.reschedule(command.newScheduledAt, command.newEndAt),
      )

      yield* _(self.sessionRepository.save(rescheduled))

      // Update Google Calendar event if one exists
      if (calendarEventId) {
        const calEnd =
          command.newEndAt && command.newEndAt > command.newScheduledAt
            ? command.newEndAt
            : new Date(command.newScheduledAt.getTime() + 60 * 60 * 1000)
        yield* _(
          Effect.tryPromise({
            catch: (error) => {
              self.logger.error(
                `Failed to update Google Calendar event ${calendarEventId}`,
                error,
              )
              return error
            },
            try: () =>
              self.googleCalendar.updateEvent({
                end: calEnd,
                eventId: calendarEventId,
                start: command.newScheduledAt,
              }),
          }).pipe(Effect.catchAll(() => Effect.void)),
        )
      }

      const data = rescheduled.toPrimitives()
      return {
        cohortId: data.cohortId,
        endAt: data.endAt,
        scheduledAt: data.scheduledAt,
        sessionId: data.id,
        status: data.status,
        title: data.title,
      }
    })
  }
}
