import { Module } from "@nestjs/common"
import { MongooseModule } from "@nestjs/mongoose"
import {
  Invitation,
  InvitationSchema,
} from "database/mongodb/models/invitation"

import { GetAllInvitationsHandler } from "./get-all-invitations.handler"
import { GetInvitationsController } from "./get-invitations.controller"

@Module({
  controllers: [GetInvitationsController],
  imports: [
    MongooseModule.forFeature([
      { name: Invitation.name, schema: InvitationSchema },
    ]),
  ],
  providers: [GetAllInvitationsHandler],
})
export class GetInvitationsModule {}
