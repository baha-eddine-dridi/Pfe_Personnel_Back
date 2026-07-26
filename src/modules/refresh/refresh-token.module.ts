import { Module } from "@nestjs/common"

import { Services } from "../../utils/constants"
import { RefreshTokenService } from "./refresh-token.service"
import { RefreshTokenCache } from "./refresh-token-cache"

@Module({
  exports: [
    RefreshTokenCache,
    RefreshTokenService,
    { provide: Services.REFRESH_TOKEN, useExisting: RefreshTokenService },
    { provide: Services.REFRESH_TOKEN_CACHE, useExisting: RefreshTokenCache },
  ],
  providers: [
    RefreshTokenCache,
    RefreshTokenService,
    { provide: Services.REFRESH_TOKEN, useExisting: RefreshTokenService },
    { provide: Services.REFRESH_TOKEN_CACHE, useExisting: RefreshTokenCache },
  ],
})
export class RefreshTokenModule {}
