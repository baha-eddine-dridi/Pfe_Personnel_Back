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
import { Repositories, UseCases } from "src/utils/constants"

import { EnrollmentModule } from "../../../../infrastructure/enrollment/enrollment.module"
import { ProgressRepository } from "../../../../infrastructure/progress/progress.repository"
import { StartLessonController } from "./start-lesson.controller"
import { StartLessonHandler } from "./start-lesson.handler"

@Module({
  controllers: [StartLessonController],
  imports: [
    MongooseModule.forFeature([
      { name: LessonProgress.name, schema: lessonProgressSchema },
      { name: ModuleProgress.name, schema: ModuleProgressSchema },
      { name: Lesson.name, schema: LessonSchema },
    ]),
    EnrollmentModule,
  ],
  providers: [
    ProgressRepository,
    { provide: Repositories.PROGRESS, useExisting: ProgressRepository },
    { provide: UseCases.START_LESSON, useClass: StartLessonHandler },
  ],
})
export class StartLessonModule {}
