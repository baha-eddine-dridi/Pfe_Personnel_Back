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
import { UpdateUserCommand } from "./update-user.command"

@Controller("users")
@UseGuards(RoleGuard("admin"))
export class UpdateUserController {
  constructor(private readonly commandBus: CommandBus) {}

  @HttpCode(HttpStatus.OK)
  @Patch(":userId")
  async updateUser(
    @Param("userId", new ValidateMongoId()) userId: string,
    @Body() body: { fullName?: string; status?: string },
  ) {
    const command = new UpdateUserCommand(userId, body.fullName, body.status)
    const result = await this.commandBus.execute(command)
    const exit = await Effect.runPromiseExit(result)

    if (Exit.isSuccess(exit)) return exit.value
    throw mapDomainError(exit.cause, "updateUser")
  }
}
