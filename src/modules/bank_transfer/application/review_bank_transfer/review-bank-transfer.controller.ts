import {
  Body,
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
import { ConfirmedGuard } from "src/guards/confirmed.guard"
import { RoleGuard } from "src/guards/role.guard"

import { ReviewBankTransferCommand } from "./review-bank-transfer.command"

type ReviewBankTransferBody = {
  decision: "approved" | "rejected"
}

@Controller("bank-transfer-requests")
@UseGuards(new ConfirmedGuard())
@UseGuards(RoleGuard("admin"))
export class ReviewBankTransferController {
  constructor(private readonly commandBus: CommandBus) {}

  @HttpCode(HttpStatus.OK)
  @Post(":bankTransferRequestId/review-decisions")
  async handle(
    @Param("bankTransferRequestId") bankTransferRequestId: string,
    @Body() body: ReviewBankTransferBody,
  ) {
    const command = new ReviewBankTransferCommand(
      bankTransferRequestId,
      body.decision,
    )
    const effect = await this.commandBus.execute(command)
    const exit = await Effect.runPromiseExit(effect)

    if (Exit.isSuccess(exit)) return exit.value

    throw mapDomainError(exit.cause, "reviewBankTransferDecision")
  }
}
