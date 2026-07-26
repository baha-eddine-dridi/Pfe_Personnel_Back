import { Controller, Get, Param, UseGuards } from "@nestjs/common"
import { QueryBus } from "@nestjs/cqrs"
import { Effect, Exit } from "effect"
import { mapDomainError } from "src/common/map-domain-error"
import { RoleGuard } from "src/guards/role.guard"
import { ValidateMongoId } from "src/pipes/validate-mongo-id"

import { GetAllModulesQuery } from "./get-all-modules.query"
import { GetModuleByIdQuery } from "./get-module-by-id.query"
import { GetModulesByCourseQuery } from "./get-modules-by-course.query"

@Controller()
export class GetModulesController {
  constructor(private readonly queryBus: QueryBus) {}

  @Get("modules")
  @UseGuards(RoleGuard("admin"))
  async getAllModules() {
    const result = await this.queryBus.execute(new GetAllModulesQuery())
    const exit = await Effect.runPromiseExit(result)
    if (Exit.isSuccess(exit)) return exit.value
    throw mapDomainError(exit.cause, "getModules")
  }

  @Get("modules/:moduleId")
  async getModuleById(
    @Param("moduleId", new ValidateMongoId()) moduleId: string,
  ) {
    const result = await this.queryBus.execute(new GetModuleByIdQuery(moduleId))
    const exit = await Effect.runPromiseExit(result)
    if (Exit.isSuccess(exit)) return exit.value
    throw mapDomainError(exit.cause, "getModule")
  }

  @Get("courses/:courseId/modules")
  async getModulesByCourse(
    @Param("courseId", new ValidateMongoId()) courseId: string,
  ) {
    const result = await this.queryBus.execute(
      new GetModulesByCourseQuery(courseId),
    )
    const exit = await Effect.runPromiseExit(result)
    if (Exit.isSuccess(exit)) return exit.value
    throw mapDomainError(exit.cause, "getCourseModules")
  }
}
