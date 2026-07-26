import {
  Body,
  Controller,
  HttpCode,
  HttpException,
  HttpStatus,
  Post,
} from "@nestjs/common"
import { CommandBus } from "@nestjs/cqrs"
import { Cause, Effect, Exit } from "effect"
import { ErrorCode } from "src/utils/constants"

import { AcceptInvitationCommand } from "../../user/application/accept_invitation/accept-invitation.command"
import { AccountSuspendedError } from "./errors/account-suspended.error"
import { LoginWithGoogleCommand } from "./login-with-google.command"
import { LoginWithGoogleHandler } from "./login-with-google.handler"

type LoginWithGoogleBody = {
  googleToken: string
  invitationId?: string
}

type LoginWithGoogleResponse = Awaited<
  ReturnType<LoginWithGoogleHandler["execute"]>
>

@Controller("auth")
export class LoginController {
  constructor(private readonly commandBus: CommandBus) {}

  @HttpCode(HttpStatus.OK)
  @Post("google/callback")
  async loginWithGoogle(@Body() body: LoginWithGoogleBody) {
    // If invitationId is present, redirect to accept-invitation flow
    if (body.invitationId) {
      const command = new AcceptInvitationCommand(
        body.invitationId,
        body.googleToken,
      )
      const commandExecutionEffect = (await this.commandBus.execute(
        command,
      )) as LoginWithGoogleResponse
      const exit = await Effect.runPromiseExit(commandExecutionEffect)

      if (Exit.isSuccess(exit)) {
        return {
          accessToken: exit.value.accessToken,
          refreshToken: exit.value.refreshToken,
        }
      }

      throw new HttpException(
        { code: ErrorCode.GOOGLE_AUTH_FAILED },
        HttpStatus.UNAUTHORIZED,
      )
    }

    // Normal login flow
    const command = new LoginWithGoogleCommand(body.googleToken)
    const commandExecutionEffect = (await this.commandBus.execute(
      command,
    )) as LoginWithGoogleResponse
    const exit = await Effect.runPromiseExit(commandExecutionEffect)

    if (Exit.isSuccess(exit)) {
      return {
        accessToken: exit.value.accessToken,
        refreshToken: exit.value.refreshToken,
      }
    }

    // Check if the failure is AccountSuspendedError
    const failureOption = Cause.failureOption(exit.cause)
    if (
      failureOption._tag === "Some" &&
      failureOption.value instanceof AccountSuspendedError
    ) {
      throw new HttpException(
        {
          code: ErrorCode.ACCOUNT_SUSPENDED,
          message: "Your account has been suspended",
        },
        HttpStatus.FORBIDDEN,
      )
    }

    throw new HttpException(
      { code: ErrorCode.GOOGLE_AUTH_FAILED },
      HttpStatus.UNAUTHORIZED,
    )
  }
}
