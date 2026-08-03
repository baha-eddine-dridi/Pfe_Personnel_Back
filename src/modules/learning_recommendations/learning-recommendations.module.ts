import { Module } from "@nestjs/common"
import { MongooseModule } from "@nestjs/mongoose"
import {
  CohortInstructor,
  CohortInstructorSchema,
} from "database/mongodb/models/cohort-instructor"
import {
  Enrollment,
  EnrollmentSchema,
} from "database/mongodb/models/enrollment"
import { Lesson, LessonSchema } from "database/mongodb/models/lesson"
import {
  LessonProgress,
  lessonProgressSchema,
} from "database/mongodb/models/lesson-progress"
import { Module as CourseModule, ModuleSchema } from "database/mongodb/models/module"
import {
  QuizAnswer,
  QuizAnswerSchema,
} from "database/mongodb/models/quiz-answer"
import {
  QuizQuestion,
  QuizQuestionSchema,
} from "database/mongodb/models/quiz-question"
import {
  QuizRevisionRecommendation,
  QuizRevisionRecommendationSchema,
} from "database/mongodb/models/quiz-revision-recommendation"

import { LearningRecommendationsController } from "./learning-recommendations.controller"
import { LearningRecommendationsService } from "./learning-recommendations.service"

@Module({
  controllers: [LearningRecommendationsController],
  exports: [LearningRecommendationsService],
  imports: [
    MongooseModule.forFeature([
      { name: CohortInstructor.name, schema: CohortInstructorSchema },
      { name: CourseModule.name, schema: ModuleSchema },
      { name: Enrollment.name, schema: EnrollmentSchema },
      { name: Lesson.name, schema: LessonSchema },
      { name: LessonProgress.name, schema: lessonProgressSchema },
      { name: QuizAnswer.name, schema: QuizAnswerSchema },
      { name: QuizQuestion.name, schema: QuizQuestionSchema },
      { name: QuizRevisionRecommendation.name, schema: QuizRevisionRecommendationSchema },
    ]),
  ],
  providers: [LearningRecommendationsService],
})
export class LearningRecommendationsModule {}
