import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpException,
  HttpStatus,
  Patch,
  Req,
  UseGuards,
} from "@nestjs/common"
import { CommandBus, QueryBus } from "@nestjs/cqrs"
import { Effect, Exit } from "effect"
import { mapDomainError } from "src/common/map-domain-error"
import { RoleGuard } from "src/guards/role.guard"
import { ErrorCode } from "src/utils/constants"

import { GetSelfProfileQuery } from "./get-self-profile.query"
import { UpdateSelfProfileCommand } from "./update-self-profile.command"

@Controller("me/profile")
@UseGuards(RoleGuard("admin", "instructor", "student"))
export class SelfProfileController {
  constructor(
    private readonly queryBus: QueryBus,
    private readonly commandBus: CommandBus,
  ) {}

  @Get()
  async getOwnProfile(@Req() req: any) {
    const jwtPayload = req.raw?.jwtPayload ?? req.jwtPayload ?? req.body
    const userId: string = jwtPayload?.userId
    const result = await this.queryBus.execute(new GetSelfProfileQuery(userId))

    if (!result) {
      throw new HttpException(
        { code: ErrorCode.USER_NOT_FOUND },
        HttpStatus.NOT_FOUND,
      )
    }

    return result
  }

  @HttpCode(HttpStatus.OK)
  @Patch()
  async updateOwnProfile(
    @Req() req: any,
    @Body() body: { avatarUrl?: string; fullName?: string },
  ) {
    const jwtPayload = req.raw?.jwtPayload ?? req.jwtPayload ?? req.body
    const userId: string = jwtPayload?.userId
    const command = new UpdateSelfProfileCommand(
      userId,
      body.fullName,
      body.avatarUrl,
    )
    const result = await this.commandBus.execute(command)
    const exit = await Effect.runPromiseExit(result)

    if (Exit.isSuccess(exit)) return exit.value
    throw mapDomainError(exit.cause, "updateSelfProfile")
  }
}
