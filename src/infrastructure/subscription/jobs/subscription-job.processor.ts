import { Processor, WorkerHost } from "@nestjs/bullmq"
import { Logger } from "@nestjs/common"
import { CommandBus } from "@nestjs/cqrs"
import { Job } from "bullmq"
import { Effect } from "effect"

import { EnrollStudentCommand } from "../../../modules/cohort/application/enroll_student/enroll-student.command"
import {
  SUBSCRIPTION_JOB_NAMES,
  SUBSCRIPTION_QUEUE,
  SubscriptionAutoEnrollJob,
} from "./subscription-job.types"

@Processor(SUBSCRIPTION_QUEUE, {
  concurrency: 5,
})
export class SubscriptionJobProcessor extends WorkerHost {
  private readonly logger = new Logger(SubscriptionJobProcessor.name)

  constructor(private readonly commandBus: CommandBus) {
    super()
  }

  async process(job: Job<SubscriptionAutoEnrollJob>): Promise<void> {
    switch (job.name) {
      case SUBSCRIPTION_JOB_NAMES.AUTO_ENROLL_STUDENT:
        await this.handleAutoEnrollStudent(job)
        break
      default:
        this.logger.warn(`Unknown job name: ${job.name}`)
    }
  }

  private async handleAutoEnrollStudent(
    job: Job<SubscriptionAutoEnrollJob>,
  ): Promise<void> {
    this.logger.log(
      `Processing auto-enroll: user ${job.data.userId} → cohort ${job.data.cohortId}`,
    )

    const command = new EnrollStudentCommand(
      job.data.cohortId,
      job.data.userId,
      job.data.subscriptionId,
    )
    const effect = await this.commandBus.execute(command)
    const result = await Effect.runPromiseExit(effect)

    if (result._tag === "Failure") {
      this.logger.error(
        `Auto-enroll failed for user ${job.data.userId} in cohort ${job.data.cohortId}`,
      )
      throw new Error(
        `Auto-enroll failed for user ${job.data.userId} in cohort ${job.data.cohortId}`,
      )
    }

    this.logger.log(
      `Auto-enroll completed: user ${job.data.userId} → cohort ${job.data.cohortId}`,
    )
  }
}
