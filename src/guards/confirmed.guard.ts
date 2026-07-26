import { CanActivate, ExecutionContext, Injectable } from "@nestjs/common"

@Injectable()
export class ConfirmedGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest()
    const payload =
      request.raw?.jwtPayload ?? request.jwtPayload ?? request.body ?? {}
    const { isConfirmed } = payload

    return isConfirmed as boolean
  }
}
