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

import { MarkAttendanceCommand } from "./mark-attendance.command"

type MarkAttendanceBody = {
  status: "absent" | "present"
  studentId: string
}

@Controller("follow-up-sessions")
@UseGuards(RoleGuard("instructor", "admin"))
export class MarkAttendanceController {
  constructor(private readonly commandBus: CommandBus) {}

  @HttpCode(HttpStatus.CREATED)
  @Post(":sessionId/attendance-records")
  async handle(
    @Param("sessionId") sessionId: string,
    @Body() body: MarkAttendanceBody,
  ) {
    const command = new MarkAttendanceCommand(
      sessionId,
      body.studentId,
      body.status,
    )
    const result = await this.commandBus.execute(command)
    const exit = await Effect.runPromiseExit(result)

    if (Exit.isSuccess(exit)) return exit.value

    throw mapDomainError(exit.cause, "markAttendance")
  }
}
