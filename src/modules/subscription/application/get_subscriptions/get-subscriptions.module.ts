import { Module } from "@nestjs/common"
import { MongooseModule } from "@nestjs/mongoose"
import {
  Subscription,
  SubscriptionSchema,
} from "database/mongodb/models/subscription"

import { GetSubscriptionByIdHandler } from "./get-subscription-by-id.handler"
import { GetSubscriptionsController } from "./get-subscriptions.controller"
import { GetSubscriptionsByUserHandler } from "./get-subscriptions-by-user.handler"

@Module({
  controllers: [GetSubscriptionsController],
  imports: [
    MongooseModule.forFeature([
      { name: Subscription.name, schema: SubscriptionSchema },
    ]),
  ],
  providers: [GetSubscriptionsByUserHandler, GetSubscriptionByIdHandler],
})
export class GetSubscriptionsModule {}
