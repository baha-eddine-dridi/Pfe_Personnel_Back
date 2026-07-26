import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  UseGuards,
} from "@nestjs/common"
import { QueryBus } from "@nestjs/cqrs"
import { RoleGuard } from "src/guards/role.guard"

import { CategoryManagementService } from "./category-management.service"
import { ListCategoriesQuery } from "./list-categories.query"

@Controller("categories")
export class ListCategoriesController {
  constructor(
    private readonly categoryManagement: CategoryManagementService,
    private readonly queryBus: QueryBus,
  ) {}

  @HttpCode(HttpStatus.CREATED)
  @Post()
  @UseGuards(RoleGuard("admin"))
  async createCategory(@Body() body: { title: string }) {
    return this.categoryManagement.create(body.title)
  }

  @Delete(":categoryId")
  @HttpCode(HttpStatus.OK)
  @UseGuards(RoleGuard("admin"))
  async deleteCategory(@Param("categoryId") categoryId: string) {
    return this.categoryManagement.delete(categoryId)
  }

  @Get()
  async listCategories() {
    return this.queryBus.execute(new ListCategoriesQuery())
  }

  @HttpCode(HttpStatus.OK)
  @Patch(":categoryId")
  @UseGuards(RoleGuard("admin"))
  async updateCategory(
    @Body() body: { title: string },
    @Param("categoryId") categoryId: string,
  ) {
    return this.categoryManagement.update(categoryId, body.title)
  }
}
