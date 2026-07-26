import { Module } from "@nestjs/common"
import { MongooseModule } from "@nestjs/mongoose"
import { WaitList, WaitlistSchema } from "database/mongodb/models/waitlist"
import { Repositories, UseCases } from "src/utils/constants"

import { WaitlistRepository } from "../../../../infrastructure/waitlist/waitlist.repository"
import { AddToWaitlistController } from "./add-to-waitlist.controller"
import { AddToWaitlistHandler } from "./add-to-waitlist.handler"

@Module({
  controllers: [AddToWaitlistController],
  imports: [
    MongooseModule.forFeature([
      { name: WaitList.name, schema: WaitlistSchema },
    ]),
  ],
  providers: [
    WaitlistRepository,
    { provide: Repositories.WAITLIST, useExisting: WaitlistRepository },
    { provide: UseCases.ADD_TO_WAITLIST, useClass: AddToWaitlistHandler },
  ],
})
export class AddToWaitlistModule {}
