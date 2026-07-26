import { Module } from "@nestjs/common"
import { MongooseModule } from "@nestjs/mongoose"
import {
  FollowUpSession,
  FollowUpSessionSchema,
} from "database/mongodb/models/follow-up-session"
import { Repositories, UseCases } from "src/utils/constants"

import { FollowUpSessionRepository } from "../../../../infrastructure/follow_up_session/follow-up-session.repository"
import { ProgressModule } from "../../../../infrastructure/progress/progress.module"
import { JoinFollowUpController } from "./join-follow-up.controller"
import { JoinFollowUpHandler } from "./join-follow-up.handler"

@Module({
  controllers: [JoinFollowUpController],
  imports: [
    MongooseModule.forFeature([
      { name: FollowUpSession.name, schema: FollowUpSessionSchema },
    ]),
    ProgressModule,
  ],
  providers: [
    FollowUpSessionRepository,
    {
      provide: Repositories.FOLLOW_UP_SESSION,
      useExisting: FollowUpSessionRepository,
    },
    { provide: UseCases.JOIN_FOLLOW_UP, useClass: JoinFollowUpHandler },
  ],
})
export class JoinFollowUpModule {}
