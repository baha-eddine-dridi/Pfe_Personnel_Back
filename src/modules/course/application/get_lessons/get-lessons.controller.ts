import {
  BadGatewayException,
  BadRequestException,
  Controller,
  Get,
  Param,
  UseGuards,
} from "@nestjs/common"
import { QueryBus } from "@nestjs/cqrs"
import { Effect, Exit } from "effect"
import { mapDomainError } from "src/common/map-domain-error"
import { RoleGuard } from "src/guards/role.guard"
import { ValidateMongoId } from "src/pipes/validate-mongo-id"

import { GetAllLessonsQuery } from "./get-all-lessons.query"
import { GetLessonByIdQuery } from "./get-lesson-by-id.query"
import { GetLessonsByCourseQuery } from "./get-lessons-by-course.query"
import { GetLessonsByModuleQuery } from "./get-lessons-by-module.query"

@Controller()
export class GetLessonsController {
  constructor(private readonly queryBus: QueryBus) {}

  @Get("lessons")
  @UseGuards(RoleGuard("admin"))
  async getAllLessons() {
    const result = await this.queryBus.execute(new GetAllLessonsQuery())
    const exit = await Effect.runPromiseExit(result)
    if (Exit.isSuccess(exit)) return exit.value
    throw mapDomainError(exit.cause, "getLessons")
  }

  @Get("lessons/:lessonId")
  @UseGuards(RoleGuard("admin"))
  async getLessonById(
    @Param("lessonId", new ValidateMongoId()) lessonId: string,
  ) {
    const result = await this.queryBus.execute(new GetLessonByIdQuery(lessonId))
    const exit = await Effect.runPromiseExit(result)
    if (Exit.isSuccess(exit)) return exit.value
    throw mapDomainError(exit.cause, "getLesson")
  }

  @Get("lessons/:lessonId/content-json")
  async getLessonJsonContent(
    @Param("lessonId", new ValidateMongoId()) lessonId: string,
  ) {
    const result = await this.queryBus.execute(new GetLessonByIdQuery(lessonId))
    const exit = await Effect.runPromiseExit(result)
    if (Exit.isFailure(exit)) {
      throw mapDomainError(exit.cause, "getLessonContent")
    }

    const lesson = exit.value as { contentURL?: string }
    if (!lesson.contentURL || !lesson.contentURL.endsWith(".json")) {
      throw new BadRequestException("Lesson content is not a JSON document")
    }

    const response = await fetch(lesson.contentURL)
    if (!response.ok) {
      throw new BadGatewayException(
        `Failed to load lesson content: HTTP ${response.status}`,
      )
    }

    try {
      return await response.json()
    } catch {
      throw new BadGatewayException("Failed to parse lesson content JSON")
    }
  }

  @Get("courses/:courseId/lessons")
  async getLessonsByCourse(
    @Param("courseId", new ValidateMongoId()) courseId: string,
  ) {
    const result = await this.queryBus.execute(
      new GetLessonsByCourseQuery(courseId),
    )
    const exit = await Effect.runPromiseExit(result)
    if (Exit.isSuccess(exit)) return exit.value
    throw mapDomainError(exit.cause, "getCourseLessons")
  }

  @Get("modules/:moduleId/lessons")
  async getLessonsByModule(
    @Param("moduleId", new ValidateMongoId()) moduleId: string,
  ) {
    const result = await this.queryBus.execute(
      new GetLessonsByModuleQuery(moduleId),
    )
    const exit = await Effect.runPromiseExit(result)
    if (Exit.isSuccess(exit)) return exit.value
    throw mapDomainError(exit.cause, "getModuleLessons")
  }
}
