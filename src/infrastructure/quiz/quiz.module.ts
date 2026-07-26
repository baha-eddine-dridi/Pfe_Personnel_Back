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

import { QuizRepository } from "../../infrastructure/quiz/quiz.repository"
import { CreateQuizQuestionModule } from "../../modules/quiz/application/create_quiz_question/create-quiz-question.module"
import { DeleteQuizQuestionModule } from "../../modules/quiz/application/delete_quiz_question/delete-quiz-question.module"
import { QuizQuestionAddedHandler } from "../../modules/quiz/application/events/quiz-question-added.handler"
import { QuizQuestionUpdatedHandler } from "../../modules/quiz/application/events/quiz-question-updated.handler"
import { GetQuizQuestionsModule } from "../../modules/quiz/application/get_quiz_questions/get-quiz-questions.module"
import { ReorderQuizQuestionsModule } from "../../modules/quiz/application/reorder_quiz_questions/reorder-quiz-questions.module"
import { UpdateQuizQuestionModule } from "../../modules/quiz/application/update_quiz_question/update-quiz-question.module"

@Module({
  exports: [
    QuizRepository,
    { provide: Repositories.QUIZ, useExisting: QuizRepository },
  ],
  imports: [
    MongooseModule.forFeature([
      { name: QuizQuestion.name, schema: QuizQuestionSchema },
      { name: QuizAnswer.name, schema: QuizAnswerSchema },
    ]),
    CreateQuizQuestionModule,
    GetQuizQuestionsModule,
    UpdateQuizQuestionModule,
    DeleteQuizQuestionModule,
    ReorderQuizQuestionsModule,
  ],
  providers: [
    QuizRepository,
    { provide: Repositories.QUIZ, useExisting: QuizRepository },
    QuizQuestionAddedHandler,
    QuizQuestionUpdatedHandler,
  ],
})
export class QuizModule {}
