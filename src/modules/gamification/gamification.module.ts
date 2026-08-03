import { Module } from "@nestjs/common"
import { MongooseModule } from "@nestjs/mongoose"

import { Course, CourseSchema } from "../../../database/mongodb/models/course"
import { GamificationEvent, GamificationEventSchema } from "../../../database/mongodb/models/gamification-event"
import { GamificationProfile, GamificationProfileSchema } from "../../../database/mongodb/models/gamification-profile"
import { Lesson, LessonSchema } from "../../../database/mongodb/models/lesson"
import { LessonProgress, lessonProgressSchema } from "../../../database/mongodb/models/lesson-progress"
import { Module as CourseModule, ModuleSchema } from "../../../database/mongodb/models/module"
import { ModuleProgress, ModuleProgressSchema } from "../../../database/mongodb/models/module-progress"
import { QuizAnswer, QuizAnswerSchema } from "../../../database/mongodb/models/quiz-answer"
import { WellbeingAssessment, WellbeingAssessmentSchema } from "../../../database/mongodb/models/wellbeing-assessment"
import { GamificationController } from "./gamification.controller"
import { GamificationService } from "./gamification.service"

@Module({
  controllers: [GamificationController],
  exports: [GamificationService],
  imports: [
    MongooseModule.forFeature([
      { name: Course.name, schema: CourseSchema },
      { name: CourseModule.name, schema: ModuleSchema },
      { name: GamificationEvent.name, schema: GamificationEventSchema },
      { name: GamificationProfile.name, schema: GamificationProfileSchema },
      { name: Lesson.name, schema: LessonSchema },
      { name: LessonProgress.name, schema: lessonProgressSchema },
      { name: ModuleProgress.name, schema: ModuleProgressSchema },
      { name: QuizAnswer.name, schema: QuizAnswerSchema },
      { name: WellbeingAssessment.name, schema: WellbeingAssessmentSchema },
    ]),
  ],
  providers: [GamificationService],
})
export class GamificationModule {}
