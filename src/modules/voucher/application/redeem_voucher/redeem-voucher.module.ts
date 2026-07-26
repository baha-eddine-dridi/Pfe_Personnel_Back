import { Module } from "@nestjs/common"
import { MongooseModule } from "@nestjs/mongoose"
import { Cohort, CohortSchema } from "database/mongodb/models/cohort"
import {
  Subscription,
  SubscriptionSchema,
} from "database/mongodb/models/subscription"
import { Voucher, VoucherSchema } from "database/mongodb/models/voucher"
import { WaitList, WaitlistSchema } from "database/mongodb/models/waitlist"
import { Repositories, UseCases } from "src/utils/constants"

import { CohortRepository } from "../../../../infrastructure/cohort/cohort.repository"
import { EnrollmentModule } from "../../../../infrastructure/enrollment/enrollment.module"
import { VoucherRepository } from "../../../../infrastructure/voucher/voucher.repository"
import { WaitlistRepository } from "../../../../infrastructure/waitlist/waitlist.repository"
import { RedeemVoucherController } from "./redeem-voucher.controller"
import { RedeemVoucherHandler } from "./redeem-voucher.handler"

@Module({
  controllers: [RedeemVoucherController],
  imports: [
    MongooseModule.forFeature([
      { name: Voucher.name, schema: VoucherSchema },
      { name: Subscription.name, schema: SubscriptionSchema },
      { name: Cohort.name, schema: CohortSchema },
      { name: WaitList.name, schema: WaitlistSchema },
    ]),
    EnrollmentModule,
  ],
  providers: [
    VoucherRepository,
    CohortRepository,
    WaitlistRepository,
    { provide: Repositories.VOUCHER, useExisting: VoucherRepository },
    { provide: Repositories.COHORT, useExisting: CohortRepository },
    { provide: Repositories.WAITLIST, useExisting: WaitlistRepository },
    { provide: UseCases.REDEEM_VOUCHER, useClass: RedeemVoucherHandler },
  ],
})
export class RedeemVoucherModule {}
