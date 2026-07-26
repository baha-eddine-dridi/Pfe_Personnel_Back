import { Module } from "@nestjs/common"
import { UseCases } from "src/utils/constants"

import { VoucherRequestModule } from "../../../../infrastructure/voucher_request/voucher-request.module"
import { RejectVoucherRequestController } from "./reject-voucher-request.controller"
import { RejectVoucherRequestHandler } from "./reject-voucher-request.handler"

@Module({
  controllers: [RejectVoucherRequestController],
  imports: [VoucherRequestModule],
  providers: [
    {
      provide: UseCases.REJECT_VOUCHER_REQUEST,
      useClass: RejectVoucherRequestHandler,
    },
  ],
})
export class RejectVoucherRequestModule {}
