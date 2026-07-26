import { Module } from "@nestjs/common"
import { MongooseModule } from "@nestjs/mongoose"
import { User, UserSchema } from "database/mongodb/models/user"
import { Repositories, UseCases } from "src/utils/constants"

import { UserRepository } from "../../../../infrastructure/user/user.repository"
import { ActivateUserController } from "./activate-user.controller"
import { ActivateUserHandler } from "./activate-user.handler"

@Module({
  controllers: [ActivateUserController],
  imports: [
    MongooseModule.forFeature([{ name: User.name, schema: UserSchema }]),
  ],
  providers: [
    UserRepository,
    { provide: Repositories.USER, useExisting: UserRepository },
    { provide: UseCases.ACTIVATE_USER, useClass: ActivateUserHandler },
  ],
})
export class ActivateUserModule {}
