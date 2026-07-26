import { Module } from "@nestjs/common"

import { EnrollmentModule } from "../../../../infrastructure/enrollment/enrollment.module"
import { VoucherRequestModule } from "../../../../infrastructure/voucher_request/voucher-request.module"
import { RequestVoucherController } from "./request-voucher.controller"
import { RequestVoucherHandler } from "./request-voucher.handler"

@Module({
  controllers: [RequestVoucherController],
  imports: [VoucherRequestModule, EnrollmentModule],
  providers: [RequestVoucherHandler],
})
export class RequestVoucherModule {}
