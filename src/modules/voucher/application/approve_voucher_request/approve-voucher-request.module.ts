import { Module } from "@nestjs/common"
import { Repositories, UseCases } from "src/utils/constants"

import { VoucherRequestModule } from "../../../../infrastructure/voucher_request/voucher-request.module"
import { ApproveVoucherRequestController } from "./approve-voucher-request.controller"
import { ApproveVoucherRequestHandler } from "./approve-voucher-request.handler"

@Module({
  controllers: [ApproveVoucherRequestController],
  imports: [VoucherRequestModule],
  providers: [
    {
      provide: UseCases.APPROVE_VOUCHER_REQUEST,
      useClass: ApproveVoucherRequestHandler,
    },
  ],
})
export class ApproveVoucherRequestModule {}
