import { Module } from "@nestjs/common"
import { MongooseModule } from "@nestjs/mongoose"
import { WaitList, WaitlistSchema } from "database/mongodb/models/waitlist"
import { Repositories } from "src/utils/constants"

import { WaitlistRepository } from "../../infrastructure/waitlist/waitlist.repository"
import { AddToWaitlistModule } from "../../modules/waitlist/application/add_to_waitlist/add-to-waitlist.module"
import { WaitlistEntryFulfilledHandler } from "../../modules/waitlist/application/events/waitlist-entry-fulfilled.handler"
import { GetWaitlistModule } from "../../modules/waitlist/application/get_waitlist/get-waitlist.module"
import { RemoveFromWaitlistModule } from "../../modules/waitlist/application/remove_from_waitlist/remove-from-waitlist.module"

@Module({
  exports: [
    WaitlistRepository,
    { provide: Repositories.WAITLIST, useExisting: WaitlistRepository },
  ],
  imports: [
    MongooseModule.forFeature([
      { name: WaitList.name, schema: WaitlistSchema },
    ]),
    AddToWaitlistModule,
    RemoveFromWaitlistModule,
    GetWaitlistModule,
  ],
  providers: [
    WaitlistRepository,
    { provide: Repositories.WAITLIST, useExisting: WaitlistRepository },
    WaitlistEntryFulfilledHandler,
  ],
})
export class WaitlistModule {}
