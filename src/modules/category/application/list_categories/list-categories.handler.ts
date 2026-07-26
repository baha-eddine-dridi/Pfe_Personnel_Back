import { IQueryHandler, QueryHandler } from "@nestjs/cqrs"
import { InjectModel } from "@nestjs/mongoose"
import { Model } from "mongoose"

import { Category as CategoryDocument } from "../../../../../database/mongodb/models/category"
import { ListCategoriesQuery } from "./list-categories.query"

@QueryHandler(ListCategoriesQuery)
export class ListCategoriesHandler implements IQueryHandler<ListCategoriesQuery> {
  constructor(
    @InjectModel(CategoryDocument.name)
    private readonly categoryModel: Model<CategoryDocument>,
  ) {}

  async execute() {
    const categories = await this.categoryModel.find().sort({ title: 1 })

    return {
      categories: categories.map((category) => ({
        categoryId: category._id.toString(),
        title: category.title,
        totalCourses: category.totalCourses,
      })),
    }
  }
}
