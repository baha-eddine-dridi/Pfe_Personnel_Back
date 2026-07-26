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

import { AddModuleCommand } from "./add-module.command"

type AddModuleBody = {
  nextModuleId?: string
  previousModuleId?: string
  title: string
}

@Controller("courses")
@UseGuards(RoleGuard("admin"))
export class AddModuleController {
  constructor(private readonly commandBus: CommandBus) {}

  @HttpCode(HttpStatus.CREATED)
  @Post(":courseId/modules")
  async handle(
    @Param("courseId") courseId: string,
    @Body() body: AddModuleBody,
  ) {
    const command = new AddModuleCommand(
      courseId,
      body.title,
      body.nextModuleId,
      body.previousModuleId,
    )
    const result = await this.commandBus.execute(command)
    const exit = await Effect.runPromiseExit(result)

    if (Exit.isSuccess(exit)) return exit.value

    throw mapDomainError(exit.cause, "createModule")
  }
}
