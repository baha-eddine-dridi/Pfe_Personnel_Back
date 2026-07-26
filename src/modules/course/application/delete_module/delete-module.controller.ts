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
import { ValidateMongoId } from "src/pipes/validate-mongo-id"

import { DeleteModuleCommand } from "./delete-module.command"

@Controller("modules")
@UseGuards(RoleGuard("admin"))
export class DeleteModuleController {
  constructor(private readonly commandBus: CommandBus) {}

  @Delete(":moduleId")
  @HttpCode(HttpStatus.NO_CONTENT)
  async handle(@Param("moduleId", new ValidateMongoId()) moduleId: string) {
    const command = new DeleteModuleCommand(moduleId)
    const result = await this.commandBus.execute(command)
    const exit = await Effect.runPromiseExit(result)

    if (Exit.isSuccess(exit)) return

    throw mapDomainError(exit.cause, "deleteModule")
  }
}
