import { Module } from "@nestjs/common"
import { MongooseModule } from "@nestjs/mongoose"
import {
  Subscription,
  SubscriptionSchema,
} from "database/mongodb/models/subscription"
import { Voucher, VoucherSchema } from "database/mongodb/models/voucher"
import { Repositories } from "src/utils/constants"

import { VoucherRepository } from "../../../../infrastructure/voucher/voucher.repository"
import { AdminVouchersController } from "./admin-vouchers.controller"
import { DeleteVoucherHandler } from "./delete-voucher.handler"
import { GetAllVouchersHandler } from "./get-all-vouchers.handler"
import { GetVoucherByIdHandler } from "./get-voucher-by-id.handler"

@Module({
  controllers: [AdminVouchersController],
  imports: [
    MongooseModule.forFeature([
      { name: Voucher.name, schema: VoucherSchema },
      { name: Subscription.name, schema: SubscriptionSchema },
    ]),
  ],
  providers: [
    VoucherRepository,
    { provide: Repositories.VOUCHER, useExisting: VoucherRepository },
    GetAllVouchersHandler,
    GetVoucherByIdHandler,
    DeleteVoucherHandler,
  ],
})
export class AdminVouchersModule {}
