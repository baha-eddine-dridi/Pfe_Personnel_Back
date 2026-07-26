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

import { ChangeModulePositionCommand } from "./change-module-position.command"

type ChangeModulePositionBody = {
  targetIndex: number
}

@Controller("modules")
@UseGuards(RoleGuard("admin"))
export class ChangeModulePositionController {
  constructor(private readonly commandBus: CommandBus) {}

  @HttpCode(HttpStatus.NO_CONTENT)
  @Post(":moduleId/position-changes")
  async handle(
    @Param("moduleId") moduleId: string,
    @Body() body: ChangeModulePositionBody,
  ) {
    const command = new ChangeModulePositionCommand(moduleId, body.targetIndex)
    const result = await this.commandBus.execute(command)
    const exit = await Effect.runPromiseExit(result)

    if (Exit.isSuccess(exit)) return

    throw mapDomainError(exit.cause, "changeModulePosition")
  }
}
