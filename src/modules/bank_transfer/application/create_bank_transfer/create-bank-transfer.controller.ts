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

import { CreateBankTransferCommand } from "./create-bank-transfer.command"

type CreateBankTransferBody = {
  bankTransferDocumentURL: string
  courseId: string
  planId?: string
  studentId: string
}

@Controller("subscriptions")
@UseGuards(new ConfirmedGuard())
@UseGuards(RoleGuard("student"))
export class CreateBankTransferController {
  constructor(private readonly commandBus: CommandBus) {}

  @HttpCode(HttpStatus.CREATED)
  @Post()
  async handle(@Body() body: CreateBankTransferBody) {
    const command = new CreateBankTransferCommand(
      body.studentId,
      body.courseId,
      body.bankTransferDocumentURL,
      body.planId,
    )
    const effect = await this.commandBus.execute(command)
    const exit = await Effect.runPromiseExit(effect)

    if (Exit.isSuccess(exit)) return exit.value

    throw mapDomainError(exit.cause, "submitBankTransfer")
  }
}
