import { Body, Controller, Param, Post, UseGuards } from "@nestjs/common"
import { CommandBus } from "@nestjs/cqrs"
import { Effect, Exit } from "effect"
import { mapDomainError } from "src/common/map-domain-error"
import { ConfirmedGuard } from "src/guards/confirmed.guard"
import { RoleGuard } from "src/guards/role.guard"

import { ValidateMongoId } from "../../../../pipes/validate-mongo-id"
import { RequestVoucherCommand } from "./request-voucher.command"

@Controller("explore/courses/:courseId/voucher-requests")
@UseGuards(RoleGuard("student"), new ConfirmedGuard())
export class RequestVoucherController {
  constructor(private readonly commandBus: CommandBus) {}

  @Post()
  async requestVoucher(
    @Body("userId", new ValidateMongoId()) studentId: string,
    @Body("planId") planId: string | undefined,
    @Param("courseId", new ValidateMongoId()) courseId: string,
  ) {
    const command = new RequestVoucherCommand(courseId, studentId, planId)

    const result = await this.commandBus.execute(command)
    const exit = await Effect.runPromiseExit(result)

    if (Exit.isSuccess(exit)) return exit.value

    throw mapDomainError(exit.cause, "requestVoucher")
  }
}
