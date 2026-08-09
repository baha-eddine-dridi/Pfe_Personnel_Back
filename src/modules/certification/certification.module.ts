import { Module } from "@nestjs/common"
import { MongooseModule } from "@nestjs/mongoose"
import { AttendanceRecord, AttendanceRecordSchema } from "database/mongodb/models/attendance-record"
import { CertificationReview, CertificationReviewSchema } from "database/mongodb/models/certification-review"
import { CohortInstructor, CohortInstructorSchema } from "database/mongodb/models/cohort-instructor"
import { Cohort, CohortSchema } from "database/mongodb/models/cohort"
import { Course, CourseSchema } from "database/mongodb/models/course"
import { Enrollment, EnrollmentSchema } from "database/mongodb/models/enrollment"
import { FollowUpSession, FollowUpSessionSchema } from "database/mongodb/models/follow-up-session"
import { Lesson, LessonSchema } from "database/mongodb/models/lesson"
import { LessonProgress, lessonProgressSchema } from "database/mongodb/models/lesson-progress"
import { Module as CourseModule, ModuleSchema } from "database/mongodb/models/module"
import { QuizAnswer, QuizAnswerSchema } from "database/mongodb/models/quiz-answer"
import { QuizQuestion, QuizQuestionSchema } from "database/mongodb/models/quiz-question"
import { Subscription, SubscriptionSchema } from "database/mongodb/models/subscription"
import { User, UserSchema } from "database/mongodb/models/user"

import { EmailModule } from "../email/email.module"
import { CertificationController } from "./certification.controller"
import { CertificationService } from "./certification.service"

@Module({
  controllers: [CertificationController],
  imports: [
    EmailModule,
    MongooseModule.forFeature([
      { name: AttendanceRecord.name, schema: AttendanceRecordSchema },
      { name: CertificationReview.name, schema: CertificationReviewSchema },
      { name: Cohort.name, schema: CohortSchema },
      { name: CohortInstructor.name, schema: CohortInstructorSchema },
      { name: Course.name, schema: CourseSchema },
      { name: CourseModule.name, schema: ModuleSchema },
      { name: Enrollment.name, schema: EnrollmentSchema },
      { name: FollowUpSession.name, schema: FollowUpSessionSchema },
      { name: Lesson.name, schema: LessonSchema },
      { name: LessonProgress.name, schema: lessonProgressSchema },
      { name: QuizAnswer.name, schema: QuizAnswerSchema },
      { name: QuizQuestion.name, schema: QuizQuestionSchema },
      { name: Subscription.name, schema: SubscriptionSchema },
      { name: User.name, schema: UserSchema },
    ]),
  ],
  providers: [CertificationService],
})
export class CertificationModule {}
