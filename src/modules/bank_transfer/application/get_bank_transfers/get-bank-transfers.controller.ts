import { Controller, Get, Param, UseGuards } from "@nestjs/common"
import { QueryBus } from "@nestjs/cqrs"
import { ConfirmedGuard } from "src/guards/confirmed.guard"
import { RoleGuard } from "src/guards/role.guard"

import { GetAllBankTransfersQuery } from "./get-all-bank-transfers.query"
import { GetBankTransferByIdQuery } from "./get-bank-transfer-by-id.query"

@Controller("bank-transfer-requests")
@UseGuards(new ConfirmedGuard())
@UseGuards(RoleGuard("admin"))
export class GetBankTransfersController {
  constructor(private readonly queryBus: QueryBus) {}

  @Get()
  async getAll() {
    return this.queryBus.execute(new GetAllBankTransfersQuery())
  }

  @Get(":bankTransferRequestId")
  async getById(@Param("bankTransferRequestId") bankTransferRequestId: string) {
    return this.queryBus.execute(
      new GetBankTransferByIdQuery(bankTransferRequestId),
    )
  }
}
