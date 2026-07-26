import { Module } from "@nestjs/common"
import { MongooseModule } from "@nestjs/mongoose"
import {
  QuizAnswer,
  QuizAnswerSchema,
} from "database/mongodb/models/quiz-answer"
import {
  QuizQuestion,
  QuizQuestionSchema,
} from "database/mongodb/models/quiz-question"
import { Repositories } from "src/utils/constants"

import { QuizRepository } from "../../../../infrastructure/quiz/quiz.repository"
import { ReorderQuizQuestionsController } from "./reorder-quiz-questions.controller"
import { ReorderQuizQuestionsHandler } from "./reorder-quiz-questions.handler"

@Module({
  controllers: [ReorderQuizQuestionsController],
  imports: [
    MongooseModule.forFeature([
      { name: QuizQuestion.name, schema: QuizQuestionSchema },
      { name: QuizAnswer.name, schema: QuizAnswerSchema },
    ]),
  ],
  providers: [
    QuizRepository,
    { provide: Repositories.QUIZ, useExisting: QuizRepository },
    ReorderQuizQuestionsHandler,
  ],
})
export class ReorderQuizQuestionsModule {}
