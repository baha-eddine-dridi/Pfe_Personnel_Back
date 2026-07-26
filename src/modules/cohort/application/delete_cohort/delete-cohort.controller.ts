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

import { DeleteCohortCommand } from "./delete-cohort.command"

@Controller("cohorts")
@UseGuards(RoleGuard("admin"))
export class DeleteCohortController {
  constructor(private readonly commandBus: CommandBus) {}

  @Delete(":cohortId")
  @HttpCode(HttpStatus.NO_CONTENT)
  async handle(@Param("cohortId") cohortId: string) {
    const command = new DeleteCohortCommand(cohortId)
    const result = await this.commandBus.execute(command)
    const exit = await Effect.runPromiseExit(result)

    if (Exit.isSuccess(exit)) return

    throw mapDomainError(exit.cause, "deleteCohort")
  }
}
