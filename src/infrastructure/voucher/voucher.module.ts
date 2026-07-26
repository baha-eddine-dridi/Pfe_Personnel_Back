import { Module } from "@nestjs/common"
import { MongooseModule } from "@nestjs/mongoose"
import {
  Subscription,
  SubscriptionSchema,
} from "database/mongodb/models/subscription"
import { Voucher, VoucherSchema } from "database/mongodb/models/voucher"
import { Repositories } from "src/utils/constants"

import { VoucherRepository } from "../../infrastructure/voucher/voucher.repository"
import { EmailModule } from "../../modules/email/email.module"
import { AdminVouchersModule } from "../../modules/voucher/application/admin_vouchers/admin-vouchers.module"
import { ApproveVoucherRequestModule } from "../../modules/voucher/application/approve_voucher_request/approve-voucher-request.module"
import { VoucherGeneratedHandler } from "../../modules/voucher/application/events/voucher-generated.handler"
import { GenerateVoucherModule } from "../../modules/voucher/application/generate_voucher/generate-voucher.module"
import { GetVouchersModule } from "../../modules/voucher/application/get_vouchers/get-vouchers.module"
import { RedeemVoucherModule } from "../../modules/voucher/application/redeem_voucher/redeem-voucher.module"
import { RejectVoucherRequestModule } from "../../modules/voucher/application/reject_voucher_request/reject-voucher-request.module"
import { UserModule } from "../user/user.module"

@Module({
  exports: [
    VoucherRepository,
    { provide: Repositories.VOUCHER, useExisting: VoucherRepository },
  ],
  imports: [
    MongooseModule.forFeature([
      { name: Voucher.name, schema: VoucherSchema },
      { name: Subscription.name, schema: SubscriptionSchema },
    ]),
    EmailModule,
    UserModule,
    AdminVouchersModule,
    ApproveVoucherRequestModule,
    GenerateVoucherModule,
    RejectVoucherRequestModule,
    RedeemVoucherModule,
    GetVouchersModule,
  ],
  providers: [
    VoucherRepository,
    { provide: Repositories.VOUCHER, useExisting: VoucherRepository },
    VoucherGeneratedHandler,
  ],
})
export class VoucherModule {}
