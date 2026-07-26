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

import { UpdateCohortCommand } from "./update-cohort.command"

type UpdateCohortBody = {
  endDate?: string
  name?: string
  startDate?: string
}

@Controller("cohorts")
@UseGuards(RoleGuard("admin"))
export class UpdateCohortController {
  constructor(private readonly commandBus: CommandBus) {}

  @HttpCode(HttpStatus.OK)
  @Patch(":cohortId")
  async handle(
    @Param("cohortId") cohortId: string,
    @Body() body: UpdateCohortBody,
  ) {
    const command = new UpdateCohortCommand(
      cohortId,
      body.name,
      body.startDate ? new Date(body.startDate) : undefined,
      body.endDate ? new Date(body.endDate) : undefined,
    )
    const result = await this.commandBus.execute(command)
    const exit = await Effect.runPromiseExit(result)

    if (Exit.isSuccess(exit)) return exit.value

    throw mapDomainError(exit.cause, "updateCohort")
  }
}
