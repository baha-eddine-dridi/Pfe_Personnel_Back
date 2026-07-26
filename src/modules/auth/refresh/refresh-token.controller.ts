import {
  Body,
  Controller,
  HttpCode,
  HttpException,
  HttpStatus,
  Post,
} from "@nestjs/common"
import { CommandBus } from "@nestjs/cqrs"
import { Effect, Exit } from "effect"
import { ErrorCode } from "src/utils/constants"

import { RefreshTokenCommand } from "./refresh-token.command"
import { RefreshTokenHandler } from "./refresh-token.handler"

type RefreshTokenBody = {
  refreshToken: string
}

type RefreshTokenResponse = Awaited<ReturnType<RefreshTokenHandler["execute"]>>

@Controller("auth")
export class RefreshTokenController {
  constructor(private readonly commandBus: CommandBus) {}

  @HttpCode(HttpStatus.OK)
  @Post("refresh-tokens")
  async refresh(@Body() body: RefreshTokenBody) {
    const command = new RefreshTokenCommand(body.refreshToken)
    const commandExecutionEffect = (await this.commandBus.execute(
      command,
    )) as RefreshTokenResponse
    const exit = await Effect.runPromiseExit(commandExecutionEffect)

    if (Exit.isSuccess(exit)) {
      return {
        accessToken: exit.value.accessToken,
        refreshToken: exit.value.refreshToken,
      }
    }

    throw new HttpException(
      { code: ErrorCode.INVALID_TOKEN },
      HttpStatus.UNAUTHORIZED,
    )
  }
}
