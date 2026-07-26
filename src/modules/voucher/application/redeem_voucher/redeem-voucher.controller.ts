import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from "@nestjs/common"
import { CommandBus } from "@nestjs/cqrs"
import { Effect, Exit } from "effect"
import { mapDomainError } from "src/common/map-domain-error"
import { ConfirmedGuard } from "src/guards/confirmed.guard"
import { RoleGuard } from "src/guards/role.guard"

import { RedeemVoucherCommand } from "./redeem-voucher.command"

type RedeemVoucherBody = {
  studentId: string
  voucherCode: string
}

@Controller("vouchers")
@UseGuards(new ConfirmedGuard())
@UseGuards(RoleGuard("student"))
export class RedeemVoucherController {
  constructor(private readonly commandBus: CommandBus) {}

  @HttpCode(HttpStatus.OK)
  @Post("redeem")
  async handle(@Body() body: RedeemVoucherBody) {
    const command = new RedeemVoucherCommand(body.voucherCode, body.studentId)
    const result = await this.commandBus.execute(command)
    const exit = await Effect.runPromiseExit(result)

    if (Exit.isSuccess(exit)) return exit.value

    throw mapDomainError(exit.cause, "redeemVoucher")
  }
}
