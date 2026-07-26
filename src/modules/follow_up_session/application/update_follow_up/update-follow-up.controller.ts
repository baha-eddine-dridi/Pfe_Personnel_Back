import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  UseGuards,
} from "@nestjs/common"
import { CommandBus } from "@nestjs/cqrs"
import { Effect, Exit } from "effect"
import { mapDomainError } from "src/common/map-domain-error"
import { RoleGuard } from "src/guards/role.guard"

import { UpdateFollowUpCommand } from "./update-follow-up.command"

type UpdateFollowUpBody = {
  meetingLink?: null | string
  modulePrerequisiteId?: null | string
  title?: string
}

@Controller("follow-up-sessions")
@UseGuards(RoleGuard("admin"))
export class UpdateFollowUpController {
  constructor(private readonly commandBus: CommandBus) {}

  @HttpCode(HttpStatus.OK)
  @Patch(":sessionId")
  async handle(
    @Param("sessionId") sessionId: string,
    @Body() body: UpdateFollowUpBody,
  ) {
    const command = new UpdateFollowUpCommand(
      sessionId,
      body.title,
      body.meetingLink,
      body.modulePrerequisiteId,
    )
    const result = await this.commandBus.execute(command)
    const exit = await Effect.runPromiseExit(result)

    if (Exit.isSuccess(exit)) return exit.value

    throw mapDomainError(exit.cause, "updateFollowUp")
  }
}
