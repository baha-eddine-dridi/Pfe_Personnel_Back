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

import { GenerateVoucherCommand } from "./generate-voucher.command"

type GenerateVoucherBody = {
  courseId: string
  planId?: string
  studentId: string
}

@Controller("vouchers")
@UseGuards(new ConfirmedGuard())
@UseGuards(RoleGuard("admin"))
export class GenerateVoucherController {
  constructor(private readonly commandBus: CommandBus) {}

  @HttpCode(HttpStatus.CREATED)
  @Post()
  async handle(@Body() body: GenerateVoucherBody) {
    const command = new GenerateVoucherCommand(
      body.courseId,
      body.studentId,
      body.planId,
    )
    const result = await this.commandBus.execute(command)
    const exit = await Effect.runPromiseExit(result)

    if (Exit.isSuccess(exit)) return exit.value

    throw mapDomainError(exit.cause, "generateVoucher")
  }
}
