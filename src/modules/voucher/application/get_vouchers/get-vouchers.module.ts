import { Module } from "@nestjs/common"
import { MongooseModule } from "@nestjs/mongoose"
import { VoucherRequestSchema } from "database/mongodb/models/voucher-request"

import { GetVoucherRequestByIdHandler } from "./get-voucher-request-by-id.handler"
import { GetVoucherRequestsHandler } from "./get-voucher-requests.handler"
import { GetVoucherRequestsByUserHandler } from "./get-voucher-requests-by-user.handler"
import { GetVouchersController } from "./get-vouchers.controller"

@Module({
  controllers: [GetVouchersController],
  imports: [
    MongooseModule.forFeature([
      { name: "voucherRequests", schema: VoucherRequestSchema },
    ]),
  ],
  providers: [
    GetVoucherRequestsHandler,
    GetVoucherRequestsByUserHandler,
    GetVoucherRequestByIdHandler,
  ],
})
export class GetVouchersModule {}
