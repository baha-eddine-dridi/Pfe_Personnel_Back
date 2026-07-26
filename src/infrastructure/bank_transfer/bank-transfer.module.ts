import { Module } from "@nestjs/common"
import { MongooseModule } from "@nestjs/mongoose"
import {
  BankTransfer,
  BankTransferSchema,
} from "database/mongodb/models/bank-transfer"
import {
  Subscription,
  SubscriptionSchema,
} from "database/mongodb/models/subscription"
import { Repositories } from "src/utils/constants"

import { CreateBankTransferModule } from "../../modules/bank_transfer/application/create_bank_transfer/create-bank-transfer.module"
import { BankTransferApprovedHandler } from "../../modules/bank_transfer/application/events/bank-transfer-approved.handler"
import { BankTransferRejectedHandler } from "../../modules/bank_transfer/application/events/bank-transfer-rejected.handler"
import { GetBankTransfersModule } from "../../modules/bank_transfer/application/get_bank_transfers/get-bank-transfers.module"
import { ReviewBankTransferModule } from "../../modules/bank_transfer/application/review_bank_transfer/review-bank-transfer.module"
import { EmailModule } from "../../modules/email/email.module"
import { BankTransferSubmittedHandler } from "../../modules/subscription/application/events/bank-transfer-submitted.handler"
import { CohortModule } from "../cohort/cohort.module"
import { CourseModule } from "../course/course.module"
import { EnrollmentModule } from "../enrollment/enrollment.module"
import { UserModule } from "../user/user.module"
import { WaitlistModule } from "../waitlist/waitlist.module"
import { BankTransferRepository } from "./bank-transfer.repository"

@Module({
  exports: [
    BankTransferRepository,
    {
      provide: Repositories.BANK_TRANSFER,
      useExisting: BankTransferRepository,
    },
  ],
  imports: [
    MongooseModule.forFeature([
      { name: Subscription.name, schema: SubscriptionSchema },
      { name: BankTransfer.name, schema: BankTransferSchema },
    ]),
    CreateBankTransferModule,
    ReviewBankTransferModule,
    GetBankTransfersModule,
    CohortModule,
    EnrollmentModule,
    WaitlistModule,
    UserModule,
    CourseModule,
    EmailModule,
  ],
  providers: [
    BankTransferRepository,
    {
      provide: Repositories.BANK_TRANSFER,
      useExisting: BankTransferRepository,
    },
    BankTransferSubmittedHandler,
    BankTransferApprovedHandler,
    BankTransferRejectedHandler,
  ],
})
export class BankTransferModule {}
