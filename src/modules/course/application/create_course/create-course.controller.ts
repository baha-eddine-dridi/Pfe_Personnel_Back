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

import { CreateCourseCommand } from "./create-course.command"
import { CreateCourseRequestArgs } from "./create-course.request.args"

@Controller("courses")
@UseGuards(RoleGuard("admin"))
export class CreateCourseController {
  constructor(private readonly commandBus: CommandBus) {}

  @HttpCode(HttpStatus.CREATED)
  @Post()
  async handle(@Body() body: CreateCourseRequestArgs) {
    const command = new CreateCourseCommand(
      body.title,
      body.description,
      body.coverUrl,
      body.categoryId,
      body.price,
      body.rate,
      body.status,
    )
    const result = await this.commandBus.execute(command)
    const exit = await Effect.runPromiseExit(result)

    if (Exit.isSuccess(exit)) return exit.value

    throw mapDomainError(exit.cause, "createCourse")
  }
}
