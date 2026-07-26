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
import { Repositories } from "src/utils/constants"

import { ProgressRepository } from "../../infrastructure/progress/progress.repository"
import { LessonCompletedHandler } from "../../modules/progress/application/events/lesson-completed.handler"

@Module({
  exports: [
    ProgressRepository,
    { provide: Repositories.PROGRESS, useExisting: ProgressRepository },
  ],
  imports: [
    MongooseModule.forFeature([
      { name: LessonProgress.name, schema: lessonProgressSchema },
      { name: ModuleProgress.name, schema: ModuleProgressSchema },
      { name: Lesson.name, schema: LessonSchema },
    ]),
  ],
  providers: [
    ProgressRepository,
    { provide: Repositories.PROGRESS, useExisting: ProgressRepository },
    LessonCompletedHandler,
  ],
})
export class ProgressModule {}
