import { BullModule } from "@nestjs/bullmq"
import { Module } from "@nestjs/common"
import { MongooseModule } from "@nestjs/mongoose"
import { Cohort, CohortSchema } from "database/mongodb/models/cohort"
import { Course, CourseSchema } from "database/mongodb/models/course"
import {
  Subscription,
  SubscriptionSchema,
} from "database/mongodb/models/subscription"

import { SubscriptionJobProcessor } from "../../infrastructure/subscription/jobs/subscription-job.processor"
import { SubscriptionJobProducer } from "../../infrastructure/subscription/jobs/subscription-job.producer"
import { SUBSCRIPTION_QUEUE } from "../../infrastructure/subscription/jobs/subscription-job.types"
import { UserModule } from "../../infrastructure/user/user.module"
import { EmailModule } from "../../modules/email/email.module"
import { CheckSubscriptionEligibilityModule } from "../../modules/subscription/application/check_eligibility/check-subscription-eligibility.module"
import { BankTransferAddedHandler } from "../../modules/subscription/application/events/bank-transfer-added.handler"
import { SubscriptionActivatedHandler } from "../../modules/subscription/application/events/subscription-activated.handler"
import { GetSubscriptionsModule } from "../../modules/subscription/application/get_subscriptions/get-subscriptions.module"

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Subscription.name, schema: SubscriptionSchema },
      { name: Cohort.name, schema: CohortSchema },
      { name: Course.name, schema: CourseSchema },
    ]),
    BullModule.registerQueue({
      connection: { url: process.env.REDIS_URL as string },
      defaultJobOptions: {
        attempts: 3,
        backoff: { delay: 1000, type: "exponential" },
      },
      name: SUBSCRIPTION_QUEUE,
    }),
    EmailModule,
    UserModule,
    GetSubscriptionsModule,
    CheckSubscriptionEligibilityModule,
  ],
  providers: [
    SubscriptionJobProducer,
    SubscriptionJobProcessor,
    SubscriptionActivatedHandler,
    BankTransferAddedHandler,
  ],
})
export class SubscriptionModule {}
