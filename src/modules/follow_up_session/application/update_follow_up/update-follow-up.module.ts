import { Module } from "@nestjs/common"
import { MongooseModule } from "@nestjs/mongoose"
import {
  FollowUpSession,
  FollowUpSessionSchema,
} from "database/mongodb/models/follow-up-session"
import { Repositories, UseCases } from "src/utils/constants"

import { FollowUpSessionRepository } from "../../../../infrastructure/follow_up_session/follow-up-session.repository"
import { UpdateFollowUpController } from "./update-follow-up.controller"
import { UpdateFollowUpHandler } from "./update-follow-up.handler"

@Module({
  controllers: [UpdateFollowUpController],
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
    { provide: UseCases.UPDATE_FOLLOW_UP, useClass: UpdateFollowUpHandler },
  ],
})
export class UpdateFollowUpModule {}
