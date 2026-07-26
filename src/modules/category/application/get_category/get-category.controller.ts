import { Controller, Get, Param } from "@nestjs/common"
import { QueryBus } from "@nestjs/cqrs"
import { ValidateMongoId } from "src/pipes/validate-mongo-id"

import { GetCategoryQuery } from "./get-category.query"

@Controller("categories")
export class GetCategoryController {
  constructor(private readonly queryBus: QueryBus) {}

  @Get(":categoryId")
  async getCategory(
    @Param("categoryId", new ValidateMongoId()) categoryId: string,
  ) {
    return this.queryBus.execute(new GetCategoryQuery(categoryId))
  }
}
