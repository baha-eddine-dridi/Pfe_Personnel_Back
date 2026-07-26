import { Module } from "@nestjs/common"
import { MongooseModule } from "@nestjs/mongoose"
import { User, UserSchema } from "database/mongodb/models/user"
import { Repositories, UseCases } from "src/utils/constants"

import { UserRepository } from "../../../../infrastructure/user/user.repository"
import { SuspendUserController } from "./suspend-user.controller"
import { SuspendUserHandler } from "./suspend-user.handler"

@Module({
  controllers: [SuspendUserController],
  imports: [
    MongooseModule.forFeature([{ name: User.name, schema: UserSchema }]),
  ],
  providers: [
    UserRepository,
    { provide: Repositories.USER, useExisting: UserRepository },
    { provide: UseCases.SUSPEND_USER, useClass: SuspendUserHandler },
  ],
})
export class SuspendUserModule {}
