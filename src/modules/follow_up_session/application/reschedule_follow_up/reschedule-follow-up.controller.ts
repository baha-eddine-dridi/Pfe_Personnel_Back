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
import { RoleGuard } from "src/guards/role.guard"

import { RescheduleFollowUpCommand } from "./reschedule-follow-up.command"

type RescheduleFollowUpBody = {
  newEndAt?: string
  newScheduledAt: string
}

@Controller("follow-up-sessions")
@UseGuards(RoleGuard("admin"))
export class RescheduleFollowUpController {
  constructor(private readonly commandBus: CommandBus) {}

  @HttpCode(HttpStatus.OK)
  @Post(":sessionId/reschedule-decisions")
  async handle(
    @Param("sessionId") sessionId: string,
    @Body() body: RescheduleFollowUpBody,
  ) {
    const command = new RescheduleFollowUpCommand(
      sessionId,
      new Date(body.newScheduledAt),
      body.newEndAt ? new Date(body.newEndAt) : undefined,
    )
    const result = await this.commandBus.execute(command)
    const exit = await Effect.runPromiseExit(result)

    if (Exit.isSuccess(exit)) return exit.value

    throw mapDomainError(exit.cause, "rescheduleFollowUp")
  }
}
