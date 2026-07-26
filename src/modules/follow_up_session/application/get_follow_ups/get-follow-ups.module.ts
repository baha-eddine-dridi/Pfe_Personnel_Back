import { Module } from "@nestjs/common"
import { MongooseModule } from "@nestjs/mongoose"
import {
  FollowUpSession,
  FollowUpSessionSchema,
} from "database/mongodb/models/follow-up-session"

import { GetFollowUpByIdHandler } from "./get-follow-up-by-id.handler"
import { GetFollowUpsController } from "./get-follow-ups.controller"
import { ListFollowUpsByCohortHandler } from "./list-follow-ups-by-cohort.handler"

@Module({
  controllers: [GetFollowUpsController],
  imports: [
    MongooseModule.forFeature([
      { name: FollowUpSession.name, schema: FollowUpSessionSchema },
    ]),
  ],
  providers: [GetFollowUpByIdHandler, ListFollowUpsByCohortHandler],
})
export class GetFollowUpsModule {}
