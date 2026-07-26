import { Module } from "@nestjs/common"
import { MongooseModule } from "@nestjs/mongoose"
import { User, UserSchema } from "database/mongodb/models/user"

import { GetAllUsersHandler } from "./get-all-users.handler"
import { GetUserByIdHandler } from "./get-user-by-id.handler"
import { GetUsersController } from "./get-users.controller"

@Module({
  controllers: [GetUsersController],
  imports: [
    MongooseModule.forFeature([{ name: User.name, schema: UserSchema }]),
  ],
  providers: [GetAllUsersHandler, GetUserByIdHandler],
})
export class GetUsersModule {}
