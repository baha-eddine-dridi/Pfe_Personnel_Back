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

import { RemoveFromWaitlistCommand } from "./remove-from-waitlist.command"

@Controller("waitlist")
@UseGuards(RoleGuard("admin"))
export class RemoveFromWaitlistController {
  constructor(private readonly commandBus: CommandBus) {}

  @Delete(":waitlistEntryId")
  @HttpCode(HttpStatus.NO_CONTENT)
  async handle(@Param("waitlistEntryId") waitlistEntryId: string) {
    const command = new RemoveFromWaitlistCommand(waitlistEntryId)
    const result = await this.commandBus.execute(command)
    const exit = await Effect.runPromiseExit(result)

    if (Exit.isSuccess(exit)) return exit.value

    throw mapDomainError(exit.cause, "removeFromWaitlist")
  }
}
