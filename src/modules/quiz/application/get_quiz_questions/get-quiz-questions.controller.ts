import { Controller, Get, Param, Req, UseGuards } from "@nestjs/common"
import { QueryBus } from "@nestjs/cqrs"
import { Effect, Exit } from "effect"
import { mapDomainError } from "src/common/map-domain-error"
import { RoleGuard } from "src/guards/role.guard"

import { GetQuizAnswersByLessonQuery } from "./get-quiz-answers-by-lesson.query"
import { GetQuizQuestionByIdQuery } from "./get-quiz-question-by-id.query"
import { GetQuizQuestionsByLessonQuery } from "./get-quiz-questions-by-lesson.query"

@Controller()
export class GetQuizQuestionsController {
  constructor(private readonly queryBus: QueryBus) {}

  @Get("lessons/:lessonId/quiz-answers")
  @UseGuards(RoleGuard("student"))
  async getAnswersByLesson(
    @Param("lessonId") lessonId: string,
    @Req() req: any,
  ) {
    const jwtPayload = req.raw?.jwtPayload ?? req.jwtPayload
    const studentId = jwtPayload?.userId
    const result = await this.queryBus.execute(
      new GetQuizAnswersByLessonQuery(lessonId, studentId),
    )
    const exit = await Effect.runPromiseExit(result)
    if (Exit.isSuccess(exit)) return exit.value
    throw mapDomainError(exit.cause, "getQuizAnswers")
  }

  @Get("quiz-questions/:quizQuestionId")
  async getQuestionById(@Param("quizQuestionId") quizQuestionId: string) {
    const result = await this.queryBus.execute(
      new GetQuizQuestionByIdQuery(quizQuestionId),
    )
    const exit = await Effect.runPromiseExit(result)
    if (Exit.isSuccess(exit)) return exit.value
    throw mapDomainError(exit.cause, "getQuizQuestion")
  }

  @Get("lessons/:lessonId/quiz-questions")
  @UseGuards(RoleGuard("admin", "student", "instructor"))
  async getQuestionsByLesson(@Param("lessonId") lessonId: string) {
    const result = await this.queryBus.execute(
      new GetQuizQuestionsByLessonQuery(lessonId),
    )
    const exit = await Effect.runPromiseExit(result)
    if (Exit.isSuccess(exit)) return exit.value
    throw mapDomainError(exit.cause, "getQuizQuestions")
  }
}
