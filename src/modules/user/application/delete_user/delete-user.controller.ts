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

import { ValidateMongoId } from "../../../../pipes/validate-mongo-id"
import { DeleteUserCommand } from "./delete-user.command"

@Controller("users")
@UseGuards(RoleGuard("admin"))
export class DeleteUserController {
  constructor(private readonly commandBus: CommandBus) {}

  @Delete(":userId")
  @HttpCode(HttpStatus.NO_CONTENT)
  async deleteUser(@Param("userId", new ValidateMongoId()) userId: string) {
    const command = new DeleteUserCommand(userId)
    const result = await this.commandBus.execute(command)
    const exit = await Effect.runPromiseExit(result)

    if (Exit.isSuccess(exit)) return
    throw mapDomainError(exit.cause, "deleteUser")
  }
}
