import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  UseGuards,
} from "@nestjs/common"
import { CommandBus } from "@nestjs/cqrs"
import { Effect, Exit } from "effect"
import { mapDomainError } from "src/common/map-domain-error"
import { ConfirmedGuard } from "src/guards/confirmed.guard"
import { RoleGuard } from "src/guards/role.guard"

import { InviteUserCommand } from "./invite-user.command"

@Controller("user-invitations")
@UseGuards(RoleGuard("admin"), new ConfirmedGuard())
export class InviteUserController {
  constructor(private readonly commandBus: CommandBus) {}

  @HttpCode(HttpStatus.CREATED)
  @Post()
  async inviteUser(
    @Body() body: { email: string; role: string },
    @Req() req: any,
  ) {
    const jwtPayload = req.raw?.jwtPayload ?? req.jwtPayload ?? req.body
    const userId: string = jwtPayload?.userId
    const command = new InviteUserCommand(body.email, body.role, userId)
    const result = await this.commandBus.execute(command)
    const exit = await Effect.runPromiseExit(result)

    if (Exit.isSuccess(exit)) return exit.value
    throw mapDomainError(exit.cause, "inviteUser")
  }
}
