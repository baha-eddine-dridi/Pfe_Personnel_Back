import { BullModule } from "@nestjs/bullmq"
import { Module } from "@nestjs/common"

import { AzureEmailService } from "./azure-email.service"
import { EmailJobProcessor } from "./email-job.processor"
import { EmailJobProducer } from "./email-job.producer"

@Module({
  exports: [AzureEmailService, EmailJobProducer],
  imports: [
    BullModule.registerQueue({
      connection: { url: process.env.REDIS_URL as string },
      name: "email",
    }),
  ],
  providers: [AzureEmailService, EmailJobProducer, EmailJobProcessor],
})
export class EmailModule {}
