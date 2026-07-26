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
import { ConfirmedGuard } from "src/guards/confirmed.guard"
import { RoleGuard } from "src/guards/role.guard"

import { AddToWaitlistCommand } from "./add-to-waitlist.command"

type AddToWaitlistBody = {
  courseId: string
  studentId: string
}

@Controller("waitlist")
@UseGuards(new ConfirmedGuard())
@UseGuards(RoleGuard("student"))
export class AddToWaitlistController {
  constructor(private readonly commandBus: CommandBus) {}

  @HttpCode(HttpStatus.CREATED)
  @Post()
  async handle(@Body() body: AddToWaitlistBody) {
    const command = new AddToWaitlistCommand(body.studentId, body.courseId)
    const result = await this.commandBus.execute(command)
    const exit = await Effect.runPromiseExit(result)

    if (Exit.isSuccess(exit)) return exit.value

    throw mapDomainError(exit.cause, "addToWaitlist")
  }
}
