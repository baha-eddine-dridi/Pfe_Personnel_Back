import { Module } from "@nestjs/common"
import { CqrsModule } from "@nestjs/cqrs"
import { MongooseModule } from "@nestjs/mongoose"
import { User, UserSchema } from "database/mongodb/models/user"
import { Repositories } from "src/utils/constants"

import { InvitationModule } from "../../../../infrastructure/invitation/invitation.module"
import { UserRepository } from "../../../../infrastructure/user/user.repository"
import { EmailModule } from "../../../email/email.module"
import { InviteUserController } from "./invite-user.controller"
import { InviteUserHandler } from "./invite-user.handler"

@Module({
  controllers: [InviteUserController],
  imports: [
    CqrsModule,
    MongooseModule.forFeature([{ name: User.name, schema: UserSchema }]),
    InvitationModule,
    EmailModule,
  ],
  providers: [
    UserRepository,
    { provide: Repositories.USER, useExisting: UserRepository },
    InviteUserHandler,
  ],
})
export class InviteUserModule {}
