import { Inject } from "@nestjs/common"
import { CommandHandler, ICommandHandler } from "@nestjs/cqrs"
import { Effect } from "effect"
import { Repositories } from "src/utils/constants"

import { VoucherNotFoundError } from "../../../../domain/voucher/errors/voucher-not-found"
import type { VoucherRepository } from "../../../../infrastructure/voucher/voucher.repository"
import { DeleteVoucherCommand } from "./delete-voucher.command"

@CommandHandler(DeleteVoucherCommand)
export class DeleteVoucherHandler implements ICommandHandler<DeleteVoucherCommand> {
  constructor(
    @Inject(Repositories.VOUCHER)
    private readonly voucherRepository: VoucherRepository,
  ) {}

  async execute(command: DeleteVoucherCommand) {
    const self = this

    return Effect.gen(function* (_) {
      const deleted = yield* _(
        self.voucherRepository.deleteById(command.voucherId),
      )

      if (!deleted) {
        return yield* _(
          Effect.fail(
            new VoucherNotFoundError({ voucherId: command.voucherId }),
          ),
        )
      }

      return { deleted: true, voucherId: command.voucherId }
    })
  }
}
