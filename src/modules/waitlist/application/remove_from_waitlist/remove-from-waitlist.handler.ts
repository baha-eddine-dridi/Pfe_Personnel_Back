import { Inject } from "@nestjs/common"
import { CommandHandler, ICommandHandler } from "@nestjs/cqrs"
import { Effect } from "effect"
import { Repositories } from "src/utils/constants"

import { WaitlistEntryNotFoundError } from "../../../../domain/waitlist/errors/waitlist-entry-not-found"
import { WaitlistEntryNotPendingError } from "../../../../domain/waitlist/errors/waitlist-entry-not-pending"
import type { WaitlistRepository } from "../../../../infrastructure/waitlist/waitlist.repository"
import { RemoveFromWaitlistCommand } from "./remove-from-waitlist.command"

@CommandHandler(RemoveFromWaitlistCommand)
export class RemoveFromWaitlistHandler implements ICommandHandler<RemoveFromWaitlistCommand> {
  constructor(
    @Inject(Repositories.WAITLIST)
    private readonly waitlistRepository: WaitlistRepository,
  ) {}

  async execute(command: RemoveFromWaitlistCommand) {
    const self = this

    return Effect.gen(function* (_) {
      const entry = yield* _(
        self.waitlistRepository.findById(command.waitlistEntryId),
      )

      if (!entry) {
        return yield* _(
          Effect.fail(
            new WaitlistEntryNotFoundError({
              waitlistEntryId: command.waitlistEntryId,
            }),
          ),
        )
      }

      if (!entry.isPending()) {
        return yield* _(
          Effect.fail(
            new WaitlistEntryNotPendingError({
              waitlistEntryId: command.waitlistEntryId,
            }),
          ),
        )
      }

      yield* _(self.waitlistRepository.delete(command.waitlistEntryId))

      return {
        waitlistEntryId: entry.id,
      }
    })
  }
}
