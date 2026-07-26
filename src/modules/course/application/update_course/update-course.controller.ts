import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  UseGuards,
} from "@nestjs/common"
import { CommandBus } from "@nestjs/cqrs"
import { Effect, Exit } from "effect"
import { mapDomainError } from "src/common/map-domain-error"
import { RoleGuard } from "src/guards/role.guard"

import { UpdateCourseCommand } from "./update-course.command"

type UpdateCourseBody = {
  categoryId?: string
  coverUrl?: string
  description?: string
  price?: number
  rate?: number
  status?: "draft" | "published"
  title?: string
}

@Controller("courses")
@UseGuards(RoleGuard("admin"))
export class UpdateCourseController {
  constructor(private readonly commandBus: CommandBus) {}

  @HttpCode(HttpStatus.OK)
  @Patch(":courseId")
  async handle(
    @Param("courseId") courseId: string,
    @Body() body: UpdateCourseBody,
  ) {
    const command = new UpdateCourseCommand(
      courseId,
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

    throw mapDomainError(exit.cause, "updateCourse")
  }
}
