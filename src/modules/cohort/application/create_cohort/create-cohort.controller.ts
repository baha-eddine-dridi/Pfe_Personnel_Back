import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from "@nestjs/common"
import { CommandBus } from "@nestjs/cqrs"
import { Effect, Exit } from "effect"
import { mapDomainError } from "src/common/map-domain-error"
import { RoleGuard } from "src/guards/role.guard"

import type { CohortStatus } from "../../../../domain/cohort/cohort"
import { CreateCohortCommand } from "./create-cohort.command"

type CreateCohortBody = {
  courseId: string
  endDate?: string
  name: string
  startDate: string
  status: CohortStatus
}

@Controller("cohorts")
@UseGuards(RoleGuard("admin"))
export class CreateCohortController {
  constructor(private readonly commandBus: CommandBus) {}

  @HttpCode(HttpStatus.CREATED)
  @Post()
  async handle(@Body() body: CreateCohortBody) {
    const command = new CreateCohortCommand(
      body.name,
      new Date(body.startDate),
      body.endDate ? new Date(body.endDate) : undefined,
      body.courseId,
      body.status,
    )
    const result = await this.commandBus.execute(command)
    const exit = await Effect.runPromiseExit(result)

    if (Exit.isSuccess(exit)) return exit.value

    throw mapDomainError(exit.cause, "createCohort")
  }
}
