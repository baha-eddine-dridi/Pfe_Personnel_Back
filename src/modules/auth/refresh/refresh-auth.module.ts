import { Module } from "@nestjs/common"

import { UserModule } from "../../../infrastructure/user/user.module"
import { UseCases } from "../../../utils/constants"
import { AccessModule } from "../../access/access.module"
import { RefreshTokenModule } from "../../refresh/refresh-token.module"
import { RefreshTokenController } from "./refresh-token.controller"
import { RefreshTokenHandler } from "./refresh-token.handler"

@Module({
  controllers: [RefreshTokenController],
  imports: [AccessModule, RefreshTokenModule, UserModule],
  providers: [
    { provide: UseCases.REFRESH_TOKEN_AUTH, useClass: RefreshTokenHandler },
  ],
})
export class RefreshAuthModule {}
