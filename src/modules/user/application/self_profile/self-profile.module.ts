import { Module } from "@nestjs/common"
import { CqrsModule } from "@nestjs/cqrs"
import { MongooseModule } from "@nestjs/mongoose"
import { User, UserSchema } from "database/mongodb/models/user"
import { Repositories } from "src/utils/constants"

import { UserRepository } from "../../../../infrastructure/user/user.repository"
import { GetSelfProfileHandler } from "./get-self-profile.handler"
import { SelfProfileController } from "./self-profile.controller"
import { UpdateSelfProfileHandler } from "./update-self-profile.handler"

@Module({
  controllers: [SelfProfileController],
  imports: [
    CqrsModule,
    MongooseModule.forFeature([{ name: User.name, schema: UserSchema }]),
  ],
  providers: [
    UserRepository,
    { provide: Repositories.USER, useExisting: UserRepository },
    GetSelfProfileHandler,
    UpdateSelfProfileHandler,
  ],
})
export class SelfProfileModule {}
