import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Param,
  Post,
} from "@nestjs/common"
import { CommandBus } from "@nestjs/cqrs"
import { Effect, Exit } from "effect"
import { mapDomainError } from "src/common/map-domain-error"

import { ValidateMongoId } from "../../../../pipes/validate-mongo-id"
import { AcceptInvitationCommand } from "./accept-invitation.command"

@Controller("user-invitations")
export class AcceptInvitationController {
  constructor(private readonly commandBus: CommandBus) {}

  @HttpCode(HttpStatus.OK)
  @Post(":invitationId/accept")
  async acceptInvitation(
    @Param("invitationId", new ValidateMongoId()) invitationId: string,
    @Body() body: { googleToken: string },
  ) {
    const command = new AcceptInvitationCommand(invitationId, body.googleToken)
    const result = await this.commandBus.execute(command)
    const exit = await Effect.runPromiseExit(result)

    if (Exit.isSuccess(exit)) return exit.value
    throw mapDomainError(exit.cause, "acceptInvitation")
  }
}
