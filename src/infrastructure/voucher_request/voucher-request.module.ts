import { Module } from "@nestjs/common"
import { MongooseModule } from "@nestjs/mongoose"

import {
  Subscription,
  SubscriptionSchema,
} from "../../../database/mongodb/models/subscription"
import {
  Voucher,
  VoucherSchema,
} from "../../../database/mongodb/models/voucher"
import { VoucherRequestSchema } from "../../../database/mongodb/models/voucher-request"
import { EmailModule } from "../../modules/email/email.module"
import { VoucherRequestApprovedHandler } from "../../modules/voucher_request/application/voucher_request_approved/voucher-request-approved.handler"
import { VoucherRequestRejectedHandler } from "../../modules/voucher_request/application/voucher_request_rejected/voucher-request-rejected.handler"
import { Repositories } from "../../utils/constants"
import { CourseModule } from "../course/course.module"
import { UserModule } from "../user/user.module"
import { VoucherRepository } from "../voucher/voucher.repository"
import { VoucherRequestRepository } from "./voucher-request.repository"

const voucherRequestModel = MongooseModule.forFeature([
  { name: "voucherRequests", schema: VoucherRequestSchema },
])

@Module({
  exports: [
    VoucherRequestRepository,
    {
      provide: Repositories.VOUCHER_REQUEST,
      useExisting: VoucherRequestRepository,
    },
  ],
  imports: [
    voucherRequestModel,
    EmailModule,
    UserModule,
    CourseModule,
    MongooseModule.forFeature([
      { name: Voucher.name, schema: VoucherSchema },
      { name: Subscription.name, schema: SubscriptionSchema },
    ]),
  ],
  providers: [
    VoucherRequestRepository,
    {
      provide: Repositories.VOUCHER_REQUEST,
      useExisting: VoucherRequestRepository,
    },
    VoucherRepository,
    VoucherRequestApprovedHandler,
    VoucherRequestRejectedHandler,
  ],
})
export class VoucherRequestModule {}
