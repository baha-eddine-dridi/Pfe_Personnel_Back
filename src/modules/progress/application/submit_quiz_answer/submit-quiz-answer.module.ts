import { Module } from "@nestjs/common"
import { MongooseModule } from "@nestjs/mongoose"
import { Lesson, LessonSchema } from "database/mongodb/models/lesson"
import {
  LessonProgress,
  lessonProgressSchema,
} from "database/mongodb/models/lesson-progress"
import {
  ModuleProgress,
  ModuleProgressSchema,
} from "database/mongodb/models/module-progress"
import {
  QuizAnswer,
  QuizAnswerSchema,
} from "database/mongodb/models/quiz-answer"
import {
  QuizQuestion,
  QuizQuestionSchema,
} from "database/mongodb/models/quiz-question"
import { Repositories, UseCases } from "src/utils/constants"
import { LearningRecommendationsModule } from "src/modules/learning_recommendations/learning-recommendations.module"
import { GamificationModule } from "src/modules/gamification/gamification.module"

import { ProgressRepository } from "../../../../infrastructure/progress/progress.repository"
import { QuizRepository } from "../../../../infrastructure/quiz/quiz.repository"
import { SubmitQuizAnswerController } from "./submit-quiz-answer.controller"
import { SubmitQuizAnswerHandler } from "./submit-quiz-answer.handler"

@Module({
  controllers: [SubmitQuizAnswerController],
  imports: [
    LearningRecommendationsModule,
    GamificationModule,
    MongooseModule.forFeature([
      { name: LessonProgress.name, schema: lessonProgressSchema },
      { name: ModuleProgress.name, schema: ModuleProgressSchema },
      { name: Lesson.name, schema: LessonSchema },
      { name: QuizQuestion.name, schema: QuizQuestionSchema },
      { name: QuizAnswer.name, schema: QuizAnswerSchema },
    ]),
  ],
  providers: [
    ProgressRepository,
    QuizRepository,
    { provide: Repositories.QUIZ, useExisting: QuizRepository },
    { provide: Repositories.PROGRESS, useExisting: ProgressRepository },
    { provide: UseCases.SUBMIT_QUIZ_ANSWER, useClass: SubmitQuizAnswerHandler },
  ],
})
export class SubmitQuizAnswerModule {}
