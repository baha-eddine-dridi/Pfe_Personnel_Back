import { Module } from "@nestjs/common"
import { MongooseModule } from "@nestjs/mongoose"
import { Category, CategorySchema } from "database/mongodb/models/category"
import { Course, CourseSchema } from "database/mongodb/models/course"

import { CategoryManagementService } from "./category-management.service"
import { ListCategoriesController } from "./list-categories.controller"
import { ListCategoriesHandler } from "./list-categories.handler"

@Module({
  controllers: [ListCategoriesController],
  imports: [
    MongooseModule.forFeature([
      { name: Category.name, schema: CategorySchema },
      { name: Course.name, schema: CourseSchema },
    ]),
  ],
  providers: [CategoryManagementService, ListCategoriesHandler],
})
export class ListCategoriesModule {}
