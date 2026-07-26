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
import { Repositories, UseCases } from "src/utils/constants"

import { BankTransferRepository } from "../../../../infrastructure/bank_transfer/bank-transfer.repository"
import { EnrollmentModule } from "../../../../infrastructure/enrollment/enrollment.module"
import { ReviewBankTransferController } from "./review-bank-transfer.controller"
import { ReviewBankTransferHandler } from "./review-bank-transfer.handler"

@Module({
  controllers: [ReviewBankTransferController],
  imports: [
    MongooseModule.forFeature([
      { name: Subscription.name, schema: SubscriptionSchema },
      { name: BankTransfer.name, schema: BankTransferSchema },
    ]),
    EnrollmentModule,
  ],
  providers: [
    BankTransferRepository,
    {
      provide: Repositories.BANK_TRANSFER,
      useExisting: BankTransferRepository,
    },
    {
      provide: UseCases.REVIEW_BANK_TRANSFER,
      useClass: ReviewBankTransferHandler,
    },
  ],
})
export class ReviewBankTransferModule {}
