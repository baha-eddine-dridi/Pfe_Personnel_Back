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
import { GetQuizQuestionsController } from "./get-quiz-questions.controller"
import {
  GetQuizAnswersByLessonHandler,
  GetQuizQuestionByIdHandler,
  GetQuizQuestionsByLessonHandler,
} from "./get-quiz-questions.handler"

@Module({
  controllers: [GetQuizQuestionsController],
  imports: [
    MongooseModule.forFeature([
      { name: QuizQuestion.name, schema: QuizQuestionSchema },
      { name: QuizAnswer.name, schema: QuizAnswerSchema },
    ]),
  ],
  providers: [
    QuizRepository,
    { provide: Repositories.QUIZ, useExisting: QuizRepository },
    GetQuizQuestionsByLessonHandler,
    GetQuizQuestionByIdHandler,
    GetQuizAnswersByLessonHandler,
  ],
})
export class GetQuizQuestionsModule {}
