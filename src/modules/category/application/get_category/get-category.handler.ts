import { IQueryHandler, QueryHandler } from "@nestjs/cqrs"
import { InjectModel } from "@nestjs/mongoose"
import { Model, Types } from "mongoose"

import { Category as CategoryDocument } from "../../../../../database/mongodb/models/category"
import { GetCategoryQuery } from "./get-category.query"

export type GetCategoryResponse = {
  categoryId: string
  title: string
  totalCourses: number
}

@QueryHandler(GetCategoryQuery)
export class GetCategoryHandler implements IQueryHandler<
  GetCategoryQuery,
  GetCategoryResponse | null
> {
  constructor(
    @InjectModel(CategoryDocument.name)
    private readonly categoryModel: Model<CategoryDocument>,
  ) {}

  async execute(query: GetCategoryQuery): Promise<GetCategoryResponse | null> {
    const category = await this.categoryModel.findOne({
      _id: new Types.ObjectId(query.categoryId),
    })

    if (!category) return null

    return {
      categoryId: category._id.toString(),
      title: category.title,
      totalCourses: category.totalCourses,
    }
  }
}
