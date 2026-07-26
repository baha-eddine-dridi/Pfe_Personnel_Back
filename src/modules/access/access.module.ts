import { Module } from "@nestjs/common"
import { JwtModule, JwtService } from "@nestjs/jwt"

import { Services } from "../../utils/constants"
import { AccessService } from "./access.service"
import { WhiteListCache } from "./white-list-cache"

@Module({
  exports: [
    AccessService,
    { provide: Services.ACCESS, useExisting: AccessService },
    { provide: Services.WHITE_LIST_CACHE, useClass: WhiteListCache },
  ],
  imports: [JwtModule.register({})],
  providers: [
    AccessService,
    { provide: Services.ACCESS, useExisting: AccessService },
    { provide: Services.WHITE_LIST_CACHE, useClass: WhiteListCache },
    {
      provide: Services.ACCESS_TOKEN,
      useExisting: JwtService,
    },
  ],
})
export class AccessModule {}
