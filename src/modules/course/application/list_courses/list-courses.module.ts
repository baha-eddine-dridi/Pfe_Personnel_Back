import { Module } from "@nestjs/common"
import { MongooseModule } from "@nestjs/mongoose"
import { Category, CategorySchema } from "database/mongodb/models/category"
import { Course, CourseSchema } from "database/mongodb/models/course"

import { ListCoursesController } from "./list-courses.controller"
import { ListCoursesHandler } from "./list-courses.handler"

@Module({
  controllers: [ListCoursesController],
  imports: [
    MongooseModule.forFeature([
      {
        name: Course.name,
        schema: CourseSchema,
      },
    ]),
    MongooseModule.forFeature([
      {
        name: Category.name,
        schema: CategorySchema,
      },
    ]),
  ],
  providers: [ListCoursesHandler],
})
export class ListCoursesModule {}
