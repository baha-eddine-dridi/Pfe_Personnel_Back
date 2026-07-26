import { Module } from "@nestjs/common"
import { CqrsModule } from "@nestjs/cqrs"
import { MongooseModule } from "@nestjs/mongoose"
import { User, UserSchema } from "database/mongodb/models/user"
import { Repositories } from "src/utils/constants"

import { UserRepository } from "../../../../infrastructure/user/user.repository"
import { ChangeUserRoleController } from "./change-role.controller"
import { ChangeUserRoleHandler } from "./change-role.handler"

@Module({
  controllers: [ChangeUserRoleController],
  imports: [
    CqrsModule,
    MongooseModule.forFeature([{ name: User.name, schema: UserSchema }]),
  ],
  providers: [
    UserRepository,
    { provide: Repositories.USER, useExisting: UserRepository },
    ChangeUserRoleHandler,
  ],
})
export class ChangeUserRoleModule {}
