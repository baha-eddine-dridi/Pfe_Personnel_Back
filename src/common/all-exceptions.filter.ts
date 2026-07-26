import * as process from "node:process"

import {
  All,
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
  Scope,
} from "@nestjs/common"
import { HttpAdapterHost } from "@nestjs/core"
import { FastifyReply } from "fastify"

import { ErrorCode } from "../utils/constants"
import { mapDomainError } from "./map-domain-error"

const defaultCodeIndexer = {
  [HttpStatus.BAD_REQUEST]: ErrorCode.INVALID_INPUT,
  [HttpStatus.FORBIDDEN]: ErrorCode.RESOURCE_ACCESS_FORBIDDEN,
  [HttpStatus.INTERNAL_SERVER_ERROR]: ErrorCode.INTERNAL_SERVER_ERROR,
  [HttpStatus.NOT_FOUND]: ErrorCode.RESOURCE_NOT_FOUND,
  [HttpStatus.UNAUTHORIZED]: ErrorCode.INVALID_TOKEN,
} as Record<HttpStatus, ErrorCode>

@Catch()
@Injectable({ scope: Scope.REQUEST })
export class AllExceptionFilter implements ExceptionFilter {
  private readonly logger: Logger = new Logger(All.name)

  constructor(private readonly httpAdapterHost: HttpAdapterHost) {}

  async catch(exception: any, host: ArgumentsHost) {
    const httpAdapter = this.httpAdapterHost.httpAdapter
    const context = host.switchToHttp()
    const response = context.getResponse<FastifyReply>()

    // Handle thrown domain TaggedErrors (e.g. from query handlers that don't use Effect)
    if (
      !(exception instanceof HttpException) &&
      exception &&
      typeof exception === "object" &&
      "_tag" in exception
    ) {
      const mapped = mapDomainError({ _tag: "Fail", error: exception })
      const mappedResponse = mapped.getResponse() as any
      const mappedStatus = mapped.getStatus()
      const payload = await this.handlePayload(mappedResponse)
      const code = this.handleExceptionCode(mappedResponse, mappedStatus)
      httpAdapter.reply(
        response,
        { code, payload, status: mappedStatus },
        mappedStatus,
      )
      return
    }

    const httpStatus =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR

    if (httpStatus === HttpStatus.INTERNAL_SERVER_ERROR) {
      if (process.env.ENV === "development") this.logger.error(exception)
    }

    const exceptionResponse =
      exception instanceof HttpException ? exception.getResponse() : undefined

    const payload = await this.handlePayload(exceptionResponse)
    const code = this.handleExceptionCode(exceptionResponse, httpStatus)
    const responseBody = { code, payload, status: httpStatus }

    httpAdapter.reply(response, responseBody, httpStatus)
  }

  private handleExceptionCode(response: any, status: HttpStatus) {
    if (response instanceof Object && Object.keys(response).includes("code")) {
      return response["code"] as string
    }
    return defaultCodeIndexer[status] ?? ErrorCode.INTERNAL_SERVER_ERROR
  }

  private async handlePayload(response: any) {
    if (
      response &&
      typeof response === "object" &&
      "payload" in response &&
      typeof response.payload === "object"
    ) {
      const useCaseName = response.useCaseName as string
      const payload = response.payload as Record<string, any>
      return { payload, useCaseName }
    }

    return undefined
  }
}
