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

import { ScheduleFollowUpCommand } from "./schedule-follow-up.command"

type ScheduleFollowUpBody = {
  endAt?: string
  meetingLink?: string
  modulePrerequisiteId?: string
  scheduledAt: string
  title: string
}

@Controller("cohorts")
@UseGuards(RoleGuard("admin"))
export class ScheduleFollowUpController {
  constructor(private readonly commandBus: CommandBus) {}

  @HttpCode(HttpStatus.CREATED)
  @Post(":cohortId/follow-up-sessions")
  async handle(
    @Param("cohortId") cohortId: string,
    @Body() body: ScheduleFollowUpBody,
  ) {
    const command = new ScheduleFollowUpCommand(
      cohortId,
      body.title,
      new Date(body.scheduledAt),
      body.endAt ? new Date(body.endAt) : undefined,
      body.meetingLink,
      body.modulePrerequisiteId,
    )
    const result = await this.commandBus.execute(command)
    const exit = await Effect.runPromiseExit(result)

    if (Exit.isSuccess(exit)) return exit.value

    throw mapDomainError(exit.cause, "scheduleFollowUp")
  }
}
