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

import { MakeReplayAvailableCommand } from "./make-replay-available.command"

type MakeReplayAvailableBody = {
  replayUrl: string
}

@Controller("follow-up-sessions")
@UseGuards(RoleGuard("admin"))
export class MakeReplayAvailableController {
  constructor(private readonly commandBus: CommandBus) {}

  @HttpCode(HttpStatus.OK)
  @Post(":sessionId/replay")
  async handle(
    @Param("sessionId") sessionId: string,
    @Body() body: MakeReplayAvailableBody,
  ) {
    const command = new MakeReplayAvailableCommand(sessionId, body.replayUrl)
    const result = await this.commandBus.execute(command)
    const exit = await Effect.runPromiseExit(result)

    if (Exit.isSuccess(exit)) return exit.value

    throw mapDomainError(exit.cause, "makeReplayAvailable")
  }
}
