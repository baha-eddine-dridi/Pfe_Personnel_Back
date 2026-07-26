import { Controller, Get, Query, ValidationPipe } from "@nestjs/common"
import { QueryBus } from "@nestjs/cqrs"
import { validationPipeOptions } from "src/common/validation-pipe-options"

import { ListCoursesQuery } from "./list-courses.query"
import { ListCoursesRequestQuery } from "./list-courses-request.query"

@Controller("courses")
export class ListCoursesController {
  constructor(private readonly queryBus: QueryBus) {}

  @Get()
  async listCourses(
    @Query(
      new ValidationPipe({
        ...validationPipeOptions,
        transform: true,
      }),
    )
    request: ListCoursesRequestQuery,
  ) {
    return this.queryBus.execute(
      new ListCoursesQuery(
        request.categoryId,
        request.offset,
        request.query,
        request.size,
        request.sort,
        request.includeDrafts,
      ),
    )
  }
}
