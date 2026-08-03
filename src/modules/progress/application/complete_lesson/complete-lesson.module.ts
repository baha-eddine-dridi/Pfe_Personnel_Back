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
import { GamificationModule } from "src/modules/gamification/gamification.module"

import { ProgressRepository } from "../../../../infrastructure/progress/progress.repository"
import { CompleteLessonController } from "./complete-lesson.controller"
import { CompleteLessonHandler } from "./complete-lesson.handler"

@Module({
  controllers: [CompleteLessonController],
  imports: [
    GamificationModule,
    MongooseModule.forFeature([
      { name: LessonProgress.name, schema: lessonProgressSchema },
      { name: ModuleProgress.name, schema: ModuleProgressSchema },
      { name: Lesson.name, schema: LessonSchema },
    ]),
  ],
  providers: [
    ProgressRepository,
    { provide: Repositories.PROGRESS, useExisting: ProgressRepository },
    { provide: UseCases.COMPLETE_LESSON, useClass: CompleteLessonHandler },
  ],
})
export class CompleteLessonModule {}
