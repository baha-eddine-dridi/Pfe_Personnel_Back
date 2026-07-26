import { Module } from "@nestjs/common"
import { MongooseModule } from "@nestjs/mongoose"
import {
  FollowUpSession,
  FollowUpSessionSchema,
} from "database/mongodb/models/follow-up-session"
import { Repositories, UseCases } from "src/utils/constants"

import { FollowUpSessionRepository } from "../../../../infrastructure/follow_up_session/follow-up-session.repository"
import { RescheduleFollowUpController } from "./reschedule-follow-up.controller"
import { RescheduleFollowUpHandler } from "./reschedule-follow-up.handler"

@Module({
  controllers: [RescheduleFollowUpController],
  imports: [
    MongooseModule.forFeature([
      { name: FollowUpSession.name, schema: FollowUpSessionSchema },
    ]),
  ],
  providers: [
    FollowUpSessionRepository,
    {
      provide: Repositories.FOLLOW_UP_SESSION,
      useExisting: FollowUpSessionRepository,
    },
    {
      provide: UseCases.RESCHEDULE_FOLLOW_UP,
      useClass: RescheduleFollowUpHandler,
    },
  ],
})
export class RescheduleFollowUpModule {}
