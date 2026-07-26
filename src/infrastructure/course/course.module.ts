import { Module } from "@nestjs/common"
import { MongooseModule } from "@nestjs/mongoose"
import { Course, CourseSchema } from "database/mongodb/models/course"
import { Lesson, LessonSchema } from "database/mongodb/models/lesson"
import {
  Module as CourseModuleDocument,
  ModuleSchema,
} from "database/mongodb/models/module"
// TODO: use case modules shouldn't be imported in infrastructure layer
import { CourseRepository } from "src/infrastructure/course/course.repository"
import { AddLessonModule } from "src/modules/course/application/add_lesson/add-lesson.module"
import { AddModuleModule } from "src/modules/course/application/add_module/add-module.module"
import { ChangeLessonPositionModule } from "src/modules/course/application/change_lesson_position/change-lesson-position.module"
import { ChangeModulePositionModule } from "src/modules/course/application/change_module_position/change-module-position.module"
import { CreateCourseModule } from "src/modules/course/application/create_course/create-course.module"
import { DeleteCourseModule } from "src/modules/course/application/delete_course/delete-course.module"
import { DeleteLessonModule } from "src/modules/course/application/delete_lesson/delete-lesson.module"
import { DeleteModuleModule } from "src/modules/course/application/delete_module/delete-module.module"
import { CourseCreatedHandler } from "src/modules/course/application/events/course-created.handler"
import { CourseDeletedHandler } from "src/modules/course/application/events/course-deleted.handler"
import { CourseUpdatedHandler } from "src/modules/course/application/events/course-updated.handler"
import { LessonAddedHandler } from "src/modules/course/application/events/lesson-added.handler"
import { LessonReorderedHandler } from "src/modules/course/application/events/lesson-reordered.handler"
import { ModuleAddedHandler } from "src/modules/course/application/events/module-added.handler"
import { ModuleReorderedHandler } from "src/modules/course/application/events/module-reordered.handler"
import { GetCourseModule } from "src/modules/course/application/get_course/get-course.module"
import { GetLessonsModule } from "src/modules/course/application/get_lessons/get-lessons.module"
import { GetModulesModule } from "src/modules/course/application/get_modules/get-modules.module"
import { LinkLessonModule } from "src/modules/course/application/link_lesson/link-lesson.module"
import { LinkModuleModule } from "src/modules/course/application/link_module/link-module.module"
import { ListCoursesModule } from "src/modules/course/application/list_courses/list-courses.module"
import { RenameModuleModule } from "src/modules/course/application/rename_module/rename-module.module"
import { UpdateCourseModule } from "src/modules/course/application/update_course/update-course.module"
import { UpdateLessonModule } from "src/modules/course/application/update_lesson/update-lesson.module"
import { Repositories } from "src/utils/constants"

@Module({
  exports: [
    CourseRepository,
    { provide: Repositories.COURSE, useExisting: CourseRepository },
  ],
  imports: [
    MongooseModule.forFeature([
      { name: Course.name, schema: CourseSchema },
      { name: CourseModuleDocument.name, schema: ModuleSchema },
      { name: Lesson.name, schema: LessonSchema },
    ]),
    CreateCourseModule,
    AddModuleModule,
    AddLessonModule,
    UpdateCourseModule,
    DeleteCourseModule,
    GetCourseModule,
    ListCoursesModule,
    RenameModuleModule,
    DeleteModuleModule,
    GetModulesModule,
    LinkModuleModule,
    ChangeModulePositionModule,
    GetLessonsModule,
    UpdateLessonModule,
    DeleteLessonModule,
    LinkLessonModule,
    ChangeLessonPositionModule,
  ],
  providers: [
    CourseRepository,
    { provide: Repositories.COURSE, useExisting: CourseRepository },
    CourseDeletedHandler,
    CourseCreatedHandler,
    CourseUpdatedHandler,
    ModuleAddedHandler,
    ModuleReorderedHandler,
    LessonAddedHandler,
    LessonReorderedHandler,
  ],
})
export class CourseModule {}
