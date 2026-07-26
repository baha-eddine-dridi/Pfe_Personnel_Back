import { Inject } from "@nestjs/common"
import { CommandHandler, ICommandHandler } from "@nestjs/cqrs"
import { Effect } from "effect"
import { Repositories } from "src/utils/constants"

import { VoucherRequestNotFoundError } from "../../../../domain/voucher_request/errors/voucher-request-not-found"
import type { VoucherRequestRepository } from "../../../../infrastructure/voucher_request/voucher-request.repository"
import { ApproveVoucherRequestCommand } from "./approve-voucher-request.command"

@CommandHandler(ApproveVoucherRequestCommand)
export class ApproveVoucherRequestHandler implements ICommandHandler<ApproveVoucherRequestCommand> {
  constructor(
    @Inject(Repositories.VOUCHER_REQUEST)
    private readonly voucherRequestRepository: VoucherRequestRepository,
  ) {}

  async execute(command: ApproveVoucherRequestCommand) {
    const self = this

    return Effect.gen(function* (_) {
      const request = yield* _(
        self.voucherRequestRepository.findRequestById(command.voucherRequestId),
      )

      if (!request) {
        return yield* _(
          Effect.fail(
            new VoucherRequestNotFoundError({
              voucherRequestId: command.voucherRequestId,
            }),
          ),
        )
      }

      const updated = yield* _(request.approve())

      yield* _(self.voucherRequestRepository.save(updated))

      const data = updated.toPrimitives()
      return {
        status: data.status,
        voucherRequestId: data.id,
      }
    })
  }
}
