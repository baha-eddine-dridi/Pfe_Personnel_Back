import {
  Controller,
  Get,
  HttpException,
  HttpStatus,
  Param,
  Query,
  UseGuards,
} from "@nestjs/common"
import { QueryBus } from "@nestjs/cqrs"
import { RoleGuard } from "src/guards/role.guard"
import { ErrorCode } from "src/utils/constants"

import { GetAllUsersQuery } from "./get-all-users.query"
import { GetUserByIdQuery } from "./get-user-by-id.query"

@Controller("users")
export class GetUsersController {
  constructor(private readonly queryBus: QueryBus) {}

  @Get(":userId")
  @UseGuards(RoleGuard("admin", "instructor", "student"))
  async getUserById(@Param("userId") userId: string) {
    const result = await this.queryBus.execute(new GetUserByIdQuery(userId))

    if (!result) {
      throw new HttpException(
        { code: ErrorCode.USER_NOT_FOUND },
        HttpStatus.NOT_FOUND,
      )
    }

    return result
  }

  @Get()
  @UseGuards(RoleGuard("admin"))
  async getUsers(
    @Query("page") page?: string,
    @Query("pageSize") pageSize?: string,
    @Query("role") role?: string,
    @Query("status") status?: string,
    @Query("search") search?: string,
  ) {
    const parsedPage = Math.max(1, parseInt(page || "1", 10) || 1)
    const parsedPageSize = Math.min(
      100,
      Math.max(1, parseInt(pageSize || "20", 10) || 20),
    )

    return this.queryBus.execute(
      new GetAllUsersQuery(parsedPage, parsedPageSize, role, status, search),
    )
  }
}
