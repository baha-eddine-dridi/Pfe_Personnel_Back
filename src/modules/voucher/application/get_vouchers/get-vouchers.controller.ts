import { Controller, Get, Param, UseGuards } from "@nestjs/common"
import { QueryBus } from "@nestjs/cqrs"
import { RoleGuard } from "src/guards/role.guard"
import { ValidateMongoId } from "src/pipes/validate-mongo-id"

import { GetVoucherRequestByIdQuery } from "./get-voucher-request-by-id.query"
import { GetVoucherRequestsQuery } from "./get-voucher-requests.query"
import { GetVoucherRequestsByUserQuery } from "./get-voucher-requests-by-user.query"

@Controller("voucher-requests")
@UseGuards(RoleGuard("admin", "student"))
export class GetVouchersController {
  constructor(private readonly queryBus: QueryBus) {}

  @Get(":voucherRequestId")
  async getVoucherRequestById(
    @Param("voucherRequestId", ValidateMongoId) voucherRequestId: string,
  ) {
    return this.queryBus.execute(
      new GetVoucherRequestByIdQuery(voucherRequestId),
    )
  }

  @Get()
  async getVoucherRequests() {
    return this.queryBus.execute(new GetVoucherRequestsQuery())
  }

  @Get("user/:userId")
  async getVoucherRequestsByUser(@Param("userId") userId: string) {
    return this.queryBus.execute(new GetVoucherRequestsByUserQuery(userId))
  }
}
