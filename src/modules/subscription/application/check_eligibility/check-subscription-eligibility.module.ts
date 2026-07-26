import { Module } from "@nestjs/common"
import { MongooseModule } from "@nestjs/mongoose"
import {
  BankTransfer,
  BankTransferSchema,
} from "database/mongodb/models/bank-transfer"
import { Cohort, CohortSchema } from "database/mongodb/models/cohort"
import {
  Enrollment,
  EnrollmentSchema,
} from "database/mongodb/models/enrollment"
import {
  VoucherRequest,
  VoucherRequestSchema,
} from "database/mongodb/models/voucher-request"
import { WaitList, WaitlistSchema } from "database/mongodb/models/waitlist"

import { CheckSubscriptionEligibilityController } from "./check-subscription-eligibility.controller"
import { CheckSubscriptionEligibilityHandler } from "./check-subscription-eligibility.handler"

@Module({
  controllers: [CheckSubscriptionEligibilityController],
  imports: [
    MongooseModule.forFeature([
      { name: Cohort.name, schema: CohortSchema },
      { name: Enrollment.name, schema: EnrollmentSchema },
      { name: BankTransfer.name, schema: BankTransferSchema },
      { name: VoucherRequest.name, schema: VoucherRequestSchema },
      { name: WaitList.name, schema: WaitlistSchema },
    ]),
  ],
  providers: [CheckSubscriptionEligibilityHandler],
})
export class CheckSubscriptionEligibilityModule {}
