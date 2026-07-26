import {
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

import { EndCohortCommand } from "./end-cohort.command"

@Controller("cohorts")
@UseGuards(RoleGuard("admin"))
export class EndCohortController {
  constructor(private readonly commandBus: CommandBus) {}

  @HttpCode(HttpStatus.OK)
  @Post(":cohortId/completion-decisions")
  async handle(@Param("cohortId") cohortId: string) {
    const command = new EndCohortCommand(cohortId)
    const result = await this.commandBus.execute(command)
    const exit = await Effect.runPromiseExit(result)

    if (Exit.isSuccess(exit)) return exit.value

    throw mapDomainError(exit.cause, "endCohort")
  }
}
