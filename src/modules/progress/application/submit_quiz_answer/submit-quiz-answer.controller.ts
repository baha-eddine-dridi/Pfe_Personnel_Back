import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  UseGuards,
} from "@nestjs/common"
import { CommandBus } from "@nestjs/cqrs"
import { Effect, Exit } from "effect"
import { mapDomainError } from "src/common/map-domain-error"
import { ConfirmedGuard } from "src/guards/confirmed.guard"
import { RoleGuard } from "src/guards/role.guard"

import { LearningRecommendationsService } from "src/modules/learning_recommendations/learning-recommendations.service"
import { GamificationService } from "src/modules/gamification/gamification.service"
import { SubmitQuizAnswerCommand } from "./submit-quiz-answer.command"

type SubmitQuizAnswerBody = {
  answer: string
  lessonId: string
  questionId: string
}

@Controller("progress")
@UseGuards(new ConfirmedGuard())
@UseGuards(RoleGuard("student"))
export class SubmitQuizAnswerController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly recommendationsService: LearningRecommendationsService,
    private readonly gamificationService: GamificationService,
  ) {}

  @HttpCode(HttpStatus.OK)
  @Post("lessons/answer")
  async handle(@Body() body: SubmitQuizAnswerBody, @Req() req: any) {
    const jwtPayload = req.raw?.jwtPayload ?? req.jwtPayload ?? req.body
    const userId: string = jwtPayload?.userId
    const command = new SubmitQuizAnswerCommand(
      userId,
      body.lessonId,
      body.questionId,
      body.answer,
    )
    const result = await this.commandBus.execute(command)
    const exit = await Effect.runPromiseExit(result)

    if (Exit.isSuccess(exit)) {
      const value = exit.value as { isCorrect?: boolean }
      void this.recommendationsService.refreshAfterQuizAnswer(userId)
      void this.gamificationService.awardQuizPassed(userId, body.lessonId, body.questionId, Boolean(value.isCorrect))
      return exit.value
    }

    throw mapDomainError(exit.cause, "answerQuestion")
  }
}


