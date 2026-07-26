import {
  Controller,
  Delete,
  HttpCode,
  HttpStatus,
  Param,
  UseGuards,
} from "@nestjs/common"
import { CommandBus } from "@nestjs/cqrs"
import { Effect, Exit } from "effect"
import { mapDomainError } from "src/common/map-domain-error"
import { RoleGuard } from "src/guards/role.guard"

import { CancelFollowUpCommand } from "./cancel-follow-up.command"

@Controller("follow-up-sessions")
@UseGuards(RoleGuard("admin"))
export class CancelFollowUpController {
  constructor(private readonly commandBus: CommandBus) {}

  @Delete(":sessionId")
  @HttpCode(HttpStatus.OK)
  async handle(@Param("sessionId") sessionId: string) {
    const command = new CancelFollowUpCommand(sessionId)
    const result = await this.commandBus.execute(command)
    const exit = await Effect.runPromiseExit(result)

    if (Exit.isSuccess(exit)) return exit.value

    throw mapDomainError(exit.cause, "cancelFollowUp")
  }
}
