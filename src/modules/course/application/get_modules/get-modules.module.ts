import { Module } from "@nestjs/common"
import { MongooseModule } from "@nestjs/mongoose"
import { Course, CourseSchema } from "database/mongodb/models/course"
import { Lesson, LessonSchema } from "database/mongodb/models/lesson"
import {
  Module as CourseModuleDoc,
  ModuleSchema,
} from "database/mongodb/models/module"
import { Repositories } from "src/utils/constants"

import { CourseRepository } from "../../../../infrastructure/course/course.repository"
import { GetModulesController } from "./get-modules.controller"
import {
  GetAllModulesHandler,
  GetModuleByIdHandler,
  GetModulesByCourseHandler,
} from "./get-modules.handler"

@Module({
  controllers: [GetModulesController],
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
    GetAllModulesHandler,
    GetModuleByIdHandler,
    GetModulesByCourseHandler,
  ],
})
export class GetModulesModule {}
