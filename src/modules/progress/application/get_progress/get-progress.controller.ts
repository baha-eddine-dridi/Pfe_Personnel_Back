import { Controller, Get, Param, UseGuards } from "@nestjs/common"
import { QueryBus } from "@nestjs/cqrs"
import { RoleGuard } from "src/guards/role.guard"

import { GetLessonProgressQuery } from "./get-lesson-progress.query"
import { GetStudentProgressQuery } from "./get-student-progress.query"

@Controller("progress")
@UseGuards(RoleGuard("student", "admin"))
export class GetProgressController {
  constructor(private readonly queryBus: QueryBus) {}

  @Get("student/:studentId/lesson/:lessonId")
  async getLessonProgress(
    @Param("studentId") studentId: string,
    @Param("lessonId") lessonId: string,
  ) {
    return this.queryBus.execute(
      new GetLessonProgressQuery(studentId, lessonId),
    )
  }

  @Get("student/:studentId")
  async getStudentProgress(@Param("studentId") studentId: string) {
    return this.queryBus.execute(new GetStudentProgressQuery(studentId))
  }
}
