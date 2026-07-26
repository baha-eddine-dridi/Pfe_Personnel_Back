import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  UseGuards,
} from "@nestjs/common"
import { CommandBus } from "@nestjs/cqrs"
import { Effect, Exit } from "effect"
import { mapDomainError } from "src/common/map-domain-error"
import { RoleGuard } from "src/guards/role.guard"

import { CreateQuizQuestionCommand } from "./create-quiz-question.command"

type CreateQuizQuestionBody = {
  idealOptions: number[]
  options: string[]
  question: string
  score: number
}

@Controller("lessons")
@UseGuards(RoleGuard("admin"))
export class CreateQuizQuestionController {
  constructor(private readonly commandBus: CommandBus) {}

  @HttpCode(HttpStatus.CREATED)
  @Post(":lessonId/quiz-questions")
  async handle(
    @Param("lessonId") lessonId: string,
    @Body() body: CreateQuizQuestionBody,
  ) {
    const command = new CreateQuizQuestionCommand(
      lessonId,
      body.question,
      body.options,
      body.idealOptions,
      body.score,
    )
    const result = await this.commandBus.execute(command)
    const exit = await Effect.runPromiseExit(result)

    if (Exit.isSuccess(exit)) return exit.value

    throw mapDomainError(exit.cause, "createQuizQuestion")
  }
}
