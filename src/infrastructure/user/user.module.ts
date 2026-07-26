import { Module } from "@nestjs/common"
import { CqrsModule } from "@nestjs/cqrs"
import { MongooseModule } from "@nestjs/mongoose"
import { User, UserSchema } from "database/mongodb/models/user"
import { Repositories } from "src/utils/constants"

import { UserRepository } from "../../infrastructure/user/user.repository"
import { AcceptInvitationModule } from "../../modules/user/application/accept_invitation/accept-invitation.module"
import { ActivateUserModule } from "../../modules/user/application/activate_user/activate-user.module"
import { ChangeUserRoleModule } from "../../modules/user/application/change_role/change-role.module"
import { DeleteUserModule } from "../../modules/user/application/delete_user/delete-user.module"
import { GetInvitationsModule } from "../../modules/user/application/get_invitations/get-invitations.module"
import { GetUsersModule } from "../../modules/user/application/get_users/get-users.module"
import { InviteUserModule } from "../../modules/user/application/invite_user/invite-user.module"
import { SelfProfileModule } from "../../modules/user/application/self_profile/self-profile.module"
import { SuspendUserModule } from "../../modules/user/application/suspend_user/suspend-user.module"
import { UpdateUserModule } from "../../modules/user/application/update_user/update-user.module"

@Module({
  exports: [
    UserRepository,
    { provide: Repositories.USER, useExisting: UserRepository },
  ],
  imports: [
    CqrsModule,
    MongooseModule.forFeature([{ name: User.name, schema: UserSchema }]),
    SuspendUserModule,
    AcceptInvitationModule,
    ActivateUserModule,
    ChangeUserRoleModule,
    DeleteUserModule,
    GetInvitationsModule,
    GetUsersModule,
    InviteUserModule,
    UpdateUserModule,
    SelfProfileModule,
  ],
  providers: [
    UserRepository,
    { provide: Repositories.USER, useExisting: UserRepository },
  ],
})
export class UserModule {}
