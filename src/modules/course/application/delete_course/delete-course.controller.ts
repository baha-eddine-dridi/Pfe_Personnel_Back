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

import { DeleteCourseCommand } from "./delete-course.command"

@Controller("courses")
@UseGuards(RoleGuard("admin"))
export class DeleteCourseController {
  constructor(private readonly commandBus: CommandBus) {}

  @Delete(":courseId")
  @HttpCode(HttpStatus.NO_CONTENT)
  async handle(@Param("courseId") courseId: string) {
    const command = new DeleteCourseCommand(courseId)
    const result = await this.commandBus.execute(command)
    const exit = await Effect.runPromiseExit(result)

    if (Exit.isSuccess(exit)) return exit.value

    throw mapDomainError(exit.cause, "deleteCourse")
  }
}
