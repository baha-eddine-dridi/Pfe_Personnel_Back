import { Module } from "@nestjs/common"
import { MongooseModule } from "@nestjs/mongoose"
import { Category, CategorySchema } from "database/mongodb/models/category"

import { GetCategoryController } from "./get-category.controller"
import { GetCategoryHandler } from "./get-category.handler"

@Module({
  controllers: [GetCategoryController],
  imports: [
    MongooseModule.forFeature([
      { name: Category.name, schema: CategorySchema },
    ]),
  ],
  providers: [GetCategoryHandler],
})
export class GetCategoryModule {}
