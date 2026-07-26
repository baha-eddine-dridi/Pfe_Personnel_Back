import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  UseGuards,
} from "@nestjs/common"
import { CommandBus, QueryBus } from "@nestjs/cqrs"
import { Effect, Exit } from "effect"
import { mapDomainError } from "src/common/map-domain-error"
import { RoleGuard } from "src/guards/role.guard"

import { AddCohortInstructorCommand } from "./add-cohort-instructor.command"
import { GetCohortInstructorsQuery } from "./get-cohort-instructors.query"
import { RemoveCohortInstructorCommand } from "./remove-cohort-instructor.command"

type AddInstructorBody = { userId: string }

@Controller("cohorts")
@UseGuards(RoleGuard("admin"))
export class CohortInstructorsController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  @HttpCode(HttpStatus.CREATED)
  @Post(":cohortId/instructors")
  async addInstructor(
    @Param("cohortId") cohortId: string,
    @Body() body: AddInstructorBody,
  ) {
    const command = new AddCohortInstructorCommand(cohortId, body.userId)
    const result = await this.commandBus.execute(command)
    const exit = await Effect.runPromiseExit(result)

    if (Exit.isSuccess(exit)) return exit.value

    throw mapDomainError(exit.cause, "addCohortInstructor")
  }

  @Get(":cohortId/instructors")
  async listInstructors(@Param("cohortId") cohortId: string) {
    return this.queryBus.execute(new GetCohortInstructorsQuery(cohortId))
  }

  @Delete(":cohortId/instructors/:userId")
  @HttpCode(HttpStatus.NO_CONTENT)
  async removeInstructor(
    @Param("cohortId") cohortId: string,
    @Param("userId") userId: string,
  ) {
    const command = new RemoveCohortInstructorCommand(cohortId, userId)
    const result = await this.commandBus.execute(command)
    const exit = await Effect.runPromiseExit(result)

    if (Exit.isSuccess(exit)) return

    throw mapDomainError(exit.cause, "expelCohortInstructor")
  }
}
