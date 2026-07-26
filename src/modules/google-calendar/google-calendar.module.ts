import { Global, Module } from "@nestjs/common"

import { GoogleCalendarService } from "./google-calendar.service"

@Global()
@Module({
  exports: [GoogleCalendarService],
  providers: [GoogleCalendarService],
})
export class GoogleCalendarModule {}
