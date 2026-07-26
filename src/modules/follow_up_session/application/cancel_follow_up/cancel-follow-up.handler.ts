import { Inject, Logger } from "@nestjs/common"
import { CommandHandler, ICommandHandler } from "@nestjs/cqrs"
import { Effect } from "effect"
import { Repositories } from "src/utils/constants"

import { FollowUpSessionNotFoundError } from "../../../../domain/follow_up_session/errors/follow-up-session-not-found"
import type { FollowUpSessionRepository } from "../../../../infrastructure/follow_up_session/follow-up-session.repository"
import { GoogleCalendarService } from "../../../google-calendar/google-calendar.service"
import { CancelFollowUpCommand } from "./cancel-follow-up.command"

@CommandHandler(CancelFollowUpCommand)
export class CancelFollowUpHandler implements ICommandHandler<CancelFollowUpCommand> {
  private readonly logger = new Logger(CancelFollowUpHandler.name)

  constructor(
    @Inject(Repositories.FOLLOW_UP_SESSION)
    private readonly sessionRepository: FollowUpSessionRepository,
    private readonly googleCalendar: GoogleCalendarService,
  ) {}

  async execute(command: CancelFollowUpCommand) {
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

      // Delete Google Calendar event if one exists
      const primitives = session.toPrimitives()
      if (primitives.calendarEventId) {
        yield* _(
          Effect.tryPromise({
            catch: (error) => {
              self.logger.error(
                `Failed to delete Google Calendar event ${primitives.calendarEventId}`,
                error,
              )
              return error
            },
            try: () =>
              self.googleCalendar.deleteEvent(primitives.calendarEventId!),
          }).pipe(Effect.catchAll(() => Effect.void)),
        )
      }

      const cancelled = yield* _(session.cancel())

      yield* _(self.sessionRepository.save(cancelled))
      yield* _(self.sessionRepository.softDelete(command.sessionId))

      return { sessionId: command.sessionId, status: "cancelled" as const }
    })
  }
}
