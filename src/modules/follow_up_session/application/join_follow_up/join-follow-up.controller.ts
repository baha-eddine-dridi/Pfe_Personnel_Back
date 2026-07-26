import {
  Controller,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Req,
  UseGuards,
} from "@nestjs/common"
import { CommandBus } from "@nestjs/cqrs"
import { Effect, Exit } from "effect"
import { mapDomainError } from "src/common/map-domain-error"
import { RoleGuard } from "src/guards/role.guard"

import { JoinFollowUpCommand } from "./join-follow-up.command"

@Controller("follow-up-sessions")
@UseGuards(RoleGuard("student", "instructor"))
export class JoinFollowUpController {
  constructor(private readonly commandBus: CommandBus) {}

  @HttpCode(HttpStatus.OK)
  @Post(":sessionId/joins")
  async handle(@Param("sessionId") sessionId: string, @Req() req: any) {
    const jwtPayload = req.raw?.jwtPayload ?? req.jwtPayload
    const userId: string = jwtPayload?.userId

    const command = new JoinFollowUpCommand(sessionId, userId)
    const result = await this.commandBus.execute(command)
    const exit = await Effect.runPromiseExit(result)

    if (Exit.isSuccess(exit)) return exit.value

    throw mapDomainError(exit.cause, "joinFollowUp")
  }
}
