import {
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  NestMiddleware,
} from "@nestjs/common"
import { Effect } from "effect"
import { FastifyReply, FastifyRequest } from "fastify"
import { AccessService, BaseToken } from "src/modules/access/access.service"
import { ErrorCode, Services } from "src/utils/constants"

export type AuthenticatedRequest = {
  body: { accessToken: string } & BaseToken & Record<string, unknown>
  jwtPayload: JwtPayload
} & FastifyRequest

export type JwtPayload = { accessToken: string } & BaseToken

@Injectable()
export class JwtMiddleware implements NestMiddleware {
  constructor(
    @Inject(Services.ACCESS)
    private readonly accessService: AccessService,
  ) {}

  async use(req: AuthenticatedRequest, res: FastifyReply, next: () => void) {
    // Let CORS preflight requests pass through
    if (req.method === "OPTIONS") {
      return next()
    }

    const authorization = req.headers["authorization"]

    if (!authorization) {
      throw new HttpException(
        {
          code: ErrorCode.INVALID_INPUT,
          payload: { authorization: "authorization header must be provided" },
        },
        HttpStatus.BAD_REQUEST,
      )
    }

    const result = await Effect.runPromiseExit(
      this.accessService.verifyToken(authorization),
    )

    if (result._tag === "Failure") {
      throw new HttpException(
        { code: ErrorCode.INVALID_TOKEN },
        HttpStatus.UNAUTHORIZED,
      )
    }

    const jwtData = {
      ...result.value,
      accessToken: authorization.split(" ")[1],
    }

    // Store on dedicated property for guards (works reliably on GET + POST with Fastify)
    ;(req as any).jwtPayload = jwtData

    // Also merge into body for controllers using @Body() on POST endpoints
    req.body = {
      ...((req.body as Record<string, unknown>) ?? {}),
      ...jwtData,
    }

    next()
  }
}
