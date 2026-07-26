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

import { ExpelStudentCommand } from "./expel-student.command"

@Controller("cohorts")
@UseGuards(RoleGuard("admin"))
export class ExpelStudentController {
  constructor(private readonly commandBus: CommandBus) {}

  @Delete(":cohortId/enrollments/:enrollmentId")
  @HttpCode(HttpStatus.NO_CONTENT)
  async handle(
    @Param("cohortId") cohortId: string,
    @Param("enrollmentId") enrollmentId: string,
  ) {
    const command = new ExpelStudentCommand(cohortId, enrollmentId)
    const result = await this.commandBus.execute(command)
    const exit = await Effect.runPromiseExit(result)

    if (Exit.isSuccess(exit)) return

    throw mapDomainError(exit.cause, "expelStudentFromCohort")
  }
}
