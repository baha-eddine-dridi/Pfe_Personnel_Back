import {
  Controller,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  UseGuards,
} from "@nestjs/common"
import { CommandBus } from "@nestjs/cqrs"
import { Effect, Exit } from "effect"
import { mapDomainError } from "src/common/map-domain-error"
import { RoleGuard } from "src/guards/role.guard"

import { RejectVoucherRequestCommand } from "./reject-voucher-request.command"

@Controller("voucher-requests")
@UseGuards(RoleGuard("admin"))
export class RejectVoucherRequestController {
  constructor(private readonly commandBus: CommandBus) {}

  @HttpCode(HttpStatus.OK)
  @Post(":voucherRequestId/rejection-decisions")
  async handle(@Param("voucherRequestId") voucherRequestId: string) {
    const command = new RejectVoucherRequestCommand(voucherRequestId)
    const result = await this.commandBus.execute(command)
    const exit = await Effect.runPromiseExit(result)

    if (Exit.isSuccess(exit)) return exit.value

    throw mapDomainError(exit.cause, "rejectVoucherRequest")
  }
}
