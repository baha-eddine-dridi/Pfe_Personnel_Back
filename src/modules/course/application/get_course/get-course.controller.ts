import { Controller, Get, Param } from "@nestjs/common"
import { QueryBus } from "@nestjs/cqrs"
import { ValidateMongoId } from "src/pipes/validate-mongo-id"

import { GetCourseQuery } from "./get-course.query"

@Controller("courses")
export class GetCourseController {
  constructor(private readonly queryBus: QueryBus) {}

  @Get(":courseId")
  async getCourse(@Param("courseId", new ValidateMongoId()) courseId: string) {
    const course = await this.queryBus.execute(new GetCourseQuery(courseId))
    return { course }
  }
}
