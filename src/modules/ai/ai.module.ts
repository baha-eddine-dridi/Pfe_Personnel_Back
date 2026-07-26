import { Module } from "@nestjs/common"
import { MongooseModule } from "@nestjs/mongoose"

import { Course, CourseSchema } from "../../../database/mongodb/models/course"
import {
  Enrollment,
  EnrollmentSchema,
} from "../../../database/mongodb/models/enrollment"
import { Lesson, LessonSchema } from "../../../database/mongodb/models/lesson"
import {
  LessonProgress,
  lessonProgressSchema,
} from "../../../database/mongodb/models/lesson-progress"
import {
  Module as CourseModule,
  ModuleSchema,
} from "../../../database/mongodb/models/module"
import {
  ModuleProgress,
  ModuleProgressSchema,
} from "../../../database/mongodb/models/module-progress"
import { Plan, PlanSchema } from "../../../database/mongodb/models/plan"
import {
  Subscription,
  SubscriptionSchema,
} from "../../../database/mongodb/models/subscription"
import { AiController } from "./ai.controller"
import { AiAdminController } from "./ai-admin.controller"
import { AiAdminMonitoringService } from "./ai-admin-monitoring.service"
import { AiContextService } from "./ai-context.service"

@Module({
  controllers: [AiController, AiAdminController],
  imports: [
    MongooseModule.forFeature([
      { name: Lesson.name, schema: LessonSchema },
      { name: CourseModule.name, schema: ModuleSchema },
      { name: Course.name, schema: CourseSchema },
      { name: Plan.name, schema: PlanSchema },
      { name: Subscription.name, schema: SubscriptionSchema },
      { name: Enrollment.name, schema: EnrollmentSchema },
      { name: LessonProgress.name, schema: lessonProgressSchema },
      { name: ModuleProgress.name, schema: ModuleProgressSchema },
    ]),
  ],
  providers: [AiContextService, AiAdminMonitoringService],
})
export class AiModule {}
