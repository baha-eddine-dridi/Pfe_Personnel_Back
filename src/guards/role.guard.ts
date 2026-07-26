import {
  CanActivate,
  ExecutionContext,
  Injectable,
  mixin,
} from "@nestjs/common"
import { Role } from "src/utils/constants"

export const RoleGuard = (...targetRoles: Array<Role>) => {
  @Injectable()
  class RoleGuardMixin implements CanActivate {
    canActivate(context: ExecutionContext): boolean {
      const request = context.switchToHttp().getRequest()
      const payload =
        request.raw?.jwtPayload ?? request.jwtPayload ?? request.body ?? {}
      const { role } = payload

      return targetRoles.includes(role)
    }
  }

  return mixin(RoleGuardMixin)
}
