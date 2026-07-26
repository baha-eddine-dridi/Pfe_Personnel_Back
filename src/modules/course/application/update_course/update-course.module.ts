import { Module } from "@nestjs/common"
import { MongooseModule } from "@nestjs/mongoose"
import { Course, CourseSchema } from "database/mongodb/models/course"
import { Lesson, LessonSchema } from "database/mongodb/models/lesson"
import {
  Module as CourseModuleDoc,
  ModuleSchema,
} from "database/mongodb/models/module"
import { Repositories, UseCases } from "src/utils/constants"

import { CourseRepository } from "../../../../infrastructure/course/course.repository"
import { UpdateCourseController } from "./update-course.controller"
import { UpdateCourseHandler } from "./update-course.handler"

@Module({
  controllers: [UpdateCourseController],
  imports: [
    MongooseModule.forFeature([
      { name: Course.name, schema: CourseSchema },
      { name: CourseModuleDoc.name, schema: ModuleSchema },
      { name: Lesson.name, schema: LessonSchema },
    ]),
  ],
  providers: [
    CourseRepository,
    { provide: Repositories.COURSE, useExisting: CourseRepository },
    { provide: UseCases.UPDATE_COURSE, useClass: UpdateCourseHandler },
  ],
})
export class UpdateCourseModule {}
