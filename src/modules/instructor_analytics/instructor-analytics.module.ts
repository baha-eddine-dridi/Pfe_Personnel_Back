import { Module } from "@nestjs/common"
import { MongooseModule } from "@nestjs/mongoose"
import {
  AttendanceRecord,
  AttendanceRecordSchema,
} from "database/mongodb/models/attendance-record"
import {
  CohortInstructor,
  CohortInstructorSchema,
} from "database/mongodb/models/cohort-instructor"
import { Cohort, CohortSchema } from "database/mongodb/models/cohort"
import { Course, CourseSchema } from "database/mongodb/models/course"
import {
  Enrollment,
  EnrollmentSchema,
} from "database/mongodb/models/enrollment"
import {
  FollowUpSession,
  FollowUpSessionSchema,
} from "database/mongodb/models/follow-up-session"
import { GamificationProfile, GamificationProfileSchema } from "database/mongodb/models/gamification-profile"
import { Lesson, LessonSchema } from "database/mongodb/models/lesson"
import {
  LessonProgress,
  lessonProgressSchema,
} from "database/mongodb/models/lesson-progress"
import {
  Module as CourseModule,
  ModuleSchema,
} from "database/mongodb/models/module"
import {
  QuizAnswer,
  QuizAnswerSchema,
} from "database/mongodb/models/quiz-answer"
import {
  QuizQuestion,
  QuizQuestionSchema,
} from "database/mongodb/models/quiz-question"
import { User, UserSchema } from "database/mongodb/models/user"
import {
  WellbeingAssessment,
  WellbeingAssessmentSchema,
} from "database/mongodb/models/wellbeing-assessment"

import { InstructorAnalyticsController } from "./instructor-analytics.controller"
import { InstructorAnalyticsService } from "./instructor-analytics.service"

@Module({
  controllers: [InstructorAnalyticsController],
  imports: [
    MongooseModule.forFeature([
      { name: AttendanceRecord.name, schema: AttendanceRecordSchema },
      { name: Cohort.name, schema: CohortSchema },
      { name: CohortInstructor.name, schema: CohortInstructorSchema },
      { name: Course.name, schema: CourseSchema },
      { name: CourseModule.name, schema: ModuleSchema },
      { name: Enrollment.name, schema: EnrollmentSchema },
      { name: FollowUpSession.name, schema: FollowUpSessionSchema },
      { name: GamificationProfile.name, schema: GamificationProfileSchema },
      { name: Lesson.name, schema: LessonSchema },
      { name: LessonProgress.name, schema: lessonProgressSchema },
      { name: QuizAnswer.name, schema: QuizAnswerSchema },
      { name: QuizQuestion.name, schema: QuizQuestionSchema },
      { name: User.name, schema: UserSchema },
      { name: WellbeingAssessment.name, schema: WellbeingAssessmentSchema },
    ]),
  ],
  providers: [InstructorAnalyticsService],
})
export class InstructorAnalyticsModule {}
