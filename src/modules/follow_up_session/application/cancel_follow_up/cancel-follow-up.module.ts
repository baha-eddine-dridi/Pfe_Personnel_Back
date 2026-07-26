import { Module } from "@nestjs/common"
import { MongooseModule } from "@nestjs/mongoose"
import {
  FollowUpSession,
  FollowUpSessionSchema,
} from "database/mongodb/models/follow-up-session"
import { Repositories, UseCases } from "src/utils/constants"

import { FollowUpSessionRepository } from "../../../../infrastructure/follow_up_session/follow-up-session.repository"
import { CancelFollowUpController } from "./cancel-follow-up.controller"
import { CancelFollowUpHandler } from "./cancel-follow-up.handler"

@Module({
  controllers: [CancelFollowUpController],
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
    { provide: UseCases.CANCEL_FOLLOW_UP, useClass: CancelFollowUpHandler },
  ],
})
export class CancelFollowUpModule {}
