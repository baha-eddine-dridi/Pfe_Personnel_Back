import { Module } from "@nestjs/common"
import { MongooseModule } from "@nestjs/mongoose"
import {
  LessonProgress,
  lessonProgressSchema,
} from "database/mongodb/models/lesson-progress"
import {
  ModuleProgress,
  ModuleProgressSchema,
} from "database/mongodb/models/module-progress"

import { GetLessonProgressHandler } from "./get-lesson-progress.handler"
import { GetProgressController } from "./get-progress.controller"
import { GetStudentProgressHandler } from "./get-student-progress.handler"

@Module({
  controllers: [GetProgressController],
  imports: [
    MongooseModule.forFeature([
      { name: LessonProgress.name, schema: lessonProgressSchema },
      { name: ModuleProgress.name, schema: ModuleProgressSchema },
    ]),
  ],
  providers: [GetLessonProgressHandler, GetStudentProgressHandler],
})
export class GetProgressModule {}
