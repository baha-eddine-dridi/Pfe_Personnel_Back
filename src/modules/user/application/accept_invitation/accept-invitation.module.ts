import { Module } from "@nestjs/common"
import { CqrsModule } from "@nestjs/cqrs"
import { MongooseModule } from "@nestjs/mongoose"
import { User, UserSchema } from "database/mongodb/models/user"
import { Repositories } from "src/utils/constants"

import { InvitationModule } from "../../../../infrastructure/invitation/invitation.module"
import { UserRepository } from "../../../../infrastructure/user/user.repository"
import { AccessModule } from "../../../access/access.module"
import { GoogleAuthService } from "../../../auth/google-auth.service"
import { EmailModule } from "../../../email/email.module"
import { RefreshTokenModule } from "../../../refresh/refresh-token.module"
import { AcceptInvitationController } from "./accept-invitation.controller"
import { AcceptInvitationHandler } from "./accept-invitation.handler"

@Module({
  controllers: [AcceptInvitationController],
  imports: [
    CqrsModule,
    MongooseModule.forFeature([{ name: User.name, schema: UserSchema }]),
    InvitationModule,
    AccessModule,
    EmailModule,
    RefreshTokenModule,
  ],
  providers: [
    UserRepository,
    { provide: Repositories.USER, useExisting: UserRepository },
    GoogleAuthService,
    AcceptInvitationHandler,
  ],
})
export class AcceptInvitationModule {}
