import {
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  UseGuards,
} from "@nestjs/common"
import { CommandBus, QueryBus } from "@nestjs/cqrs"
import { Effect, Exit } from "effect"
import { mapDomainError } from "src/common/map-domain-error"
import { ConfirmedGuard } from "src/guards/confirmed.guard"
import { RoleGuard } from "src/guards/role.guard"
import { ValidateMongoId } from "src/pipes/validate-mongo-id"

import { DeleteVoucherCommand } from "./delete-voucher.command"
import { GetAllVouchersQuery } from "./get-all-vouchers.query"
import { GetVoucherByIdQuery } from "./get-voucher-by-id.query"

@Controller("vouchers")
@UseGuards(new ConfirmedGuard())
@UseGuards(RoleGuard("admin"))
export class AdminVouchersController {
  constructor(
    private readonly queryBus: QueryBus,
    private readonly commandBus: CommandBus,
  ) {}

  @Delete(":voucherId")
  @HttpCode(HttpStatus.OK)
  async deleteVoucher(@Param("voucherId", ValidateMongoId) voucherId: string) {
    const result = await this.commandBus.execute(
      new DeleteVoucherCommand(voucherId),
    )
    const exit = await Effect.runPromiseExit(result)

    if (Exit.isSuccess(exit)) return exit.value

    throw mapDomainError(exit.cause, "deleteVoucher")
  }

  @Get(":voucherId")
  async getVoucherById(@Param("voucherId", ValidateMongoId) voucherId: string) {
    return this.queryBus.execute(new GetVoucherByIdQuery(voucherId))
  }

  @Get()
  async listVouchers() {
    return this.queryBus.execute(new GetAllVouchersQuery())
  }
}
