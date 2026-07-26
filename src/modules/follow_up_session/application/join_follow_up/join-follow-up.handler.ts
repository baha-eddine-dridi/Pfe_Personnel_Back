import { Inject } from "@nestjs/common"
import { CommandHandler, ICommandHandler } from "@nestjs/cqrs"
import { Effect } from "effect"
import { Repositories } from "src/utils/constants"

import { FollowUpAccessBlockedByModulePrerequisiteError } from "../../../../domain/follow_up_session/errors/follow-up-access-blocked"
import { FollowUpSessionNotFoundError } from "../../../../domain/follow_up_session/errors/follow-up-session-not-found"
import type { FollowUpSessionRepository } from "../../../../infrastructure/follow_up_session/follow-up-session.repository"
import type { ProgressRepository } from "../../../../infrastructure/progress/progress.repository"
import { JoinFollowUpCommand } from "./join-follow-up.command"

@CommandHandler(JoinFollowUpCommand)
export class JoinFollowUpHandler implements ICommandHandler<JoinFollowUpCommand> {
  constructor(
    @Inject(Repositories.FOLLOW_UP_SESSION)
    private readonly sessionRepository: FollowUpSessionRepository,
    @Inject(Repositories.PROGRESS)
    private readonly progressRepository: ProgressRepository,
  ) {}

  async execute(command: JoinFollowUpCommand) {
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

      const data = session.toPrimitives()

      // Check module prerequisite if one is set
      if (data.modulePrerequisiteId) {
        const moduleProgress = yield* _(
          self.progressRepository.findModuleProgress(
            command.userId,
            data.modulePrerequisiteId,
          ),
        )

        if (!moduleProgress || !moduleProgress.isCompleted()) {
          return yield* _(
            Effect.fail(
              new FollowUpAccessBlockedByModulePrerequisiteError({
                modulePrerequisiteId: data.modulePrerequisiteId,
                sessionId: command.sessionId,
                studentId: command.userId,
              }),
            ),
          )
        }
      }

      return {
        allowed: true,
        cohortId: data.cohortId,
        scheduledAt: data.scheduledAt,
        sessionId: data.id,
        status: data.status,
        title: data.title,
      }
    })
  }
}
