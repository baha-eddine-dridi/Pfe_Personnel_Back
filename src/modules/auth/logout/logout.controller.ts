import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  Req,
} from "@nestjs/common"
import { CommandBus } from "@nestjs/cqrs"
import { Effect } from "effect"

import { LogoutCommand } from "./logout.command"
import { LogoutHandler } from "./logout.handler"

type LogoutBody = {
  refreshToken: string
}

type LogoutResponse = Awaited<ReturnType<LogoutHandler["execute"]>>

@Controller("auth")
export class LogoutController {
  constructor(private readonly commandBus: CommandBus) {}

  @HttpCode(HttpStatus.OK)
  @Post("logout")
  async logout(@Body() body: LogoutBody, @Req() req: any) {
    const jwtPayload = req.raw?.jwtPayload ?? req.jwtPayload ?? req.body
    const userId: string = jwtPayload?.userId
    const accessToken: string = jwtPayload?.accessToken
    const command = new LogoutCommand(userId, body.refreshToken, accessToken)
    const commandExecutionEffect = (await this.commandBus.execute(
      command,
    )) as LogoutResponse
    await Effect.runPromiseExit(commandExecutionEffect)

    return { success: true }
  }
}
