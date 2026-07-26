import { Module } from "@nestjs/common"
import { MongooseModule } from "@nestjs/mongoose"
import { WaitList, WaitlistSchema } from "database/mongodb/models/waitlist"
import { Repositories, UseCases } from "src/utils/constants"

import { WaitlistRepository } from "../../../../infrastructure/waitlist/waitlist.repository"
import { RemoveFromWaitlistController } from "./remove-from-waitlist.controller"
import { RemoveFromWaitlistHandler } from "./remove-from-waitlist.handler"

@Module({
  controllers: [RemoveFromWaitlistController],
  imports: [
    MongooseModule.forFeature([
      { name: WaitList.name, schema: WaitlistSchema },
    ]),
  ],
  providers: [
    WaitlistRepository,
    { provide: Repositories.WAITLIST, useExisting: WaitlistRepository },
    {
      provide: UseCases.REMOVE_FROM_WAITLIST,
      useClass: RemoveFromWaitlistHandler,
    },
  ],
})
export class RemoveFromWaitlistModule {}
