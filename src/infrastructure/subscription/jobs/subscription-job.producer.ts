import { Injectable } from "@nestjs/common"
import { Queue } from "bullmq"
import { Effect } from "effect"

import {
  SUBSCRIPTION_JOB_NAMES,
  SUBSCRIPTION_QUEUE,
  SubscriptionAutoEnrollJob,
} from "./subscription-job.types"

export type QueueError = {
  readonly _tag: "QueueError"
  readonly cause: unknown
}

const makeQueueError = (cause: unknown): QueueError => ({
  _tag: "QueueError",
  cause,
})

@Injectable()
export class SubscriptionJobProducer {
  private readonly queue: Queue<SubscriptionAutoEnrollJob>

  constructor() {
    const connection = { url: process.env.REDIS_URL as string }

    this.queue = new Queue<SubscriptionAutoEnrollJob>(SUBSCRIPTION_QUEUE, {
      connection,
    })
  }

  enqueueAutoEnrollStudent(
    payload: SubscriptionAutoEnrollJob,
  ): Effect.Effect<void, QueueError, never> {
    const self = this

    return Effect.gen(function* (_) {
      yield* _(
        Effect.tryPromise({
          catch: makeQueueError,
          try: () =>
            self.queue.add(SUBSCRIPTION_JOB_NAMES.AUTO_ENROLL_STUDENT, payload),
        }),
      )
    })
  }
}
