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

import { RenameModuleCommand } from "./rename-module.command"

type RenameModuleBody = {
  title: string
}

@Controller("modules")
@UseGuards(RoleGuard("admin"))
export class RenameModuleController {
  constructor(private readonly commandBus: CommandBus) {}

  @HttpCode(HttpStatus.NO_CONTENT)
  @Patch(":moduleId")
  async handle(
    @Param("moduleId") moduleId: string,
    @Body() body: RenameModuleBody,
  ) {
    const command = new RenameModuleCommand(moduleId, body.title)
    const result = await this.commandBus.execute(command)
    const exit = await Effect.runPromiseExit(result)

    if (Exit.isSuccess(exit)) return

    throw mapDomainError(exit.cause, "renameModule")
  }
}
