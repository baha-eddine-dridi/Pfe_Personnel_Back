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
import { ConfirmedGuard } from "src/guards/confirmed.guard"
import { RoleGuard } from "src/guards/role.guard"

import { EnrollStudentCommand } from "./enroll-student.command"

type EnrollStudentBody = { studentId: string; subscriptionId: string }

@Controller("cohorts")
@UseGuards(new ConfirmedGuard())
@UseGuards(RoleGuard("admin"))
export class EnrollStudentController {
  constructor(private readonly commandBus: CommandBus) {}

  @HttpCode(HttpStatus.OK)
  @Post(":cohortId/enrollments")
  async handle(
    @Param("cohortId") cohortId: string,
    @Body() body: EnrollStudentBody,
  ) {
    const command = new EnrollStudentCommand(
      cohortId,
      body.studentId,
      body.subscriptionId,
    )
    const result = await this.commandBus.execute(command)
    const exit = await Effect.runPromiseExit(result)

    if (Exit.isSuccess(exit)) return exit.value

    throw mapDomainError(exit.cause, "addStudentToCohort")
  }
}
