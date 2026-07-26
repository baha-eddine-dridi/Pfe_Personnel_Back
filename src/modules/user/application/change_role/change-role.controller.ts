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

import { ValidateMongoId } from "../../../../pipes/validate-mongo-id"
import { ChangeUserRoleCommand } from "./change-role.command"

@Controller("users")
@UseGuards(RoleGuard("admin"))
export class ChangeUserRoleController {
  constructor(private readonly commandBus: CommandBus) {}

  @HttpCode(HttpStatus.NO_CONTENT)
  @Patch(":userId/role")
  async changeRole(
    @Param("userId", new ValidateMongoId()) userId: string,
    @Body() body: { newRole: string },
  ) {
    const command = new ChangeUserRoleCommand(userId, body.newRole)
    const result = await this.commandBus.execute(command)
    const exit = await Effect.runPromiseExit(result)

    if (Exit.isSuccess(exit)) return
    throw mapDomainError(exit.cause, "changeUserRole")
  }
}
