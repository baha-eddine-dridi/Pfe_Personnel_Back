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

import { LinkModuleCommand } from "./link-module.command"

type LinkModuleBody = {
  nextModuleId?: string
  previousModuleId?: string
}

@Controller("modules")
@UseGuards(RoleGuard("admin"))
export class LinkModuleController {
  constructor(private readonly commandBus: CommandBus) {}

  @HttpCode(HttpStatus.NO_CONTENT)
  @Post(":moduleId/link-actions")
  async handle(
    @Param("moduleId") moduleId: string,
    @Body() body: LinkModuleBody,
  ) {
    const command = new LinkModuleCommand(
      moduleId,
      body.nextModuleId,
      body.previousModuleId,
    )
    const result = await this.commandBus.execute(command)
    const exit = await Effect.runPromiseExit(result)

    if (Exit.isSuccess(exit)) return

    throw mapDomainError(exit.cause, "linkModule")
  }
}
