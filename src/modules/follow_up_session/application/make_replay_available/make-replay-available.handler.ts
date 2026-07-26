import { Inject } from "@nestjs/common"
import { CommandHandler, ICommandHandler } from "@nestjs/cqrs"
import { Effect } from "effect"
import { Repositories } from "src/utils/constants"

import { FollowUpSessionNotFoundError } from "../../../../domain/follow_up_session/errors/follow-up-session-not-found"
import type { FollowUpSessionRepository } from "../../../../infrastructure/follow_up_session/follow-up-session.repository"
import { MakeReplayAvailableCommand } from "./make-replay-available.command"

@CommandHandler(MakeReplayAvailableCommand)
export class MakeReplayAvailableHandler implements ICommandHandler<MakeReplayAvailableCommand> {
  constructor(
    @Inject(Repositories.FOLLOW_UP_SESSION)
    private readonly sessionRepository: FollowUpSessionRepository,
  ) {}

  async execute(command: MakeReplayAvailableCommand) {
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

      const updated = session.makeReplayAvailable(command.replayUrl)

      yield* _(self.sessionRepository.save(updated))

      const data = updated.toPrimitives()
      return {
        replayAvailable: data.replayAvailable,
        replayUrl: data.replayUrl,
        sessionId: data.id,
      }
    })
  }
}
