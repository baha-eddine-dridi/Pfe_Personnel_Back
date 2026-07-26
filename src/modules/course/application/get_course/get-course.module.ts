import { Module } from "@nestjs/common"
import { MongooseModule } from "@nestjs/mongoose"
import { Course, CourseSchema } from "database/mongodb/models/course"

import { GetCourseController } from "./get-course.controller"
import { GetCourseHandler } from "./get-course.handler"

@Module({
  controllers: [GetCourseController],
  imports: [
    MongooseModule.forFeature([
      {
        name: Course.name,
        schema: CourseSchema,
      },
    ]),
  ],
  providers: [GetCourseHandler],
})
export class GetCourseModule {}
