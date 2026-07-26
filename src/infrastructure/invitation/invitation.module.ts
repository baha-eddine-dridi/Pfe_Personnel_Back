import { Module } from "@nestjs/common"
import { CqrsModule } from "@nestjs/cqrs"
import { MongooseModule } from "@nestjs/mongoose"

import {
  Invitation,
  InvitationSchema,
} from "../../../database/mongodb/models/invitation"
import { Repositories } from "../../utils/constants"
import { InvitationRepository } from "./invitation.repository"

@Module({
  exports: [
    InvitationRepository,
    { provide: Repositories.INVITATION, useExisting: InvitationRepository },
  ],
  imports: [
    CqrsModule,
    MongooseModule.forFeature([
      { name: Invitation.name, schema: InvitationSchema },
    ]),
  ],
  providers: [
    InvitationRepository,
    { provide: Repositories.INVITATION, useExisting: InvitationRepository },
  ],
})
export class InvitationModule {}
