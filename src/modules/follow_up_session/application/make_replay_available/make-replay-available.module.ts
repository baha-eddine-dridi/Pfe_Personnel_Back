import { Module } from "@nestjs/common"
import { MongooseModule } from "@nestjs/mongoose"
import {
  FollowUpSession,
  FollowUpSessionSchema,
} from "database/mongodb/models/follow-up-session"
import { Repositories, UseCases } from "src/utils/constants"

import { FollowUpSessionRepository } from "../../../../infrastructure/follow_up_session/follow-up-session.repository"
import { MakeReplayAvailableController } from "./make-replay-available.controller"
import { MakeReplayAvailableHandler } from "./make-replay-available.handler"

@Module({
  controllers: [MakeReplayAvailableController],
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
      provide: UseCases.MAKE_REPLAY_AVAILABLE,
      useClass: MakeReplayAvailableHandler,
    },
  ],
})
export class MakeReplayAvailableModule {}
