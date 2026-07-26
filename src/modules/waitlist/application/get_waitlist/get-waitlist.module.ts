import { Module } from "@nestjs/common"
import { MongooseModule } from "@nestjs/mongoose"
import { WaitList, WaitlistSchema } from "database/mongodb/models/waitlist"

import { GetWaitlistController } from "./get-waitlist.controller"
import { GetWaitlistHandler } from "./get-waitlist.handler"

@Module({
  controllers: [GetWaitlistController],
  imports: [
    MongooseModule.forFeature([
      { name: WaitList.name, schema: WaitlistSchema },
    ]),
  ],
  providers: [GetWaitlistHandler],
})
export class GetWaitlistModule {}
