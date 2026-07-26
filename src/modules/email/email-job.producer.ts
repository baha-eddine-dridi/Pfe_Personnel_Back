import { Injectable } from "@nestjs/common"
import { Queue } from "bullmq"
import { Effect } from "effect"

import {
  BankTransferApprovedEmailJob,
  BankTransferRejectedEmailJob,
  EMAIL_JOB_NAMES,
  EmailJobPayload,
  EnrollmentApprovedEmailJob,
  FollowUpSessionReminderEmailJob,
  InvitationEmailJob,
  NewUserEmailJob,
  PaymentApprovedEmailJob,
  PaymentRejectedEmailJob,
  SubscriptionActivatedEmailJob,
  VoucherApprovedEmailJob,
  VoucherCodeEmailJob,
  VoucherRejectedEmailJob,
} from "./email-job.types"

export type QueueError = {
  readonly _tag: "QueueError"
  readonly cause: unknown
}

const makeQueueError = (cause: unknown): QueueError => ({
  _tag: "QueueError",
  cause,
})

@Injectable()
export class EmailJobProducer {
  private readonly queue: Queue<EmailJobPayload>

  constructor() {
    const connection = { url: process.env.REDIS_URL as string }

    this.queue = new Queue<EmailJobPayload>("email", { connection })
  }

  cancelFollowUpSessionReminder(
    jobId: string,
  ): Effect.Effect<void, QueueError, never> {
    const self = this

    return Effect.gen(function* (_) {
      yield* _(
        Effect.tryPromise({
          catch: makeQueueError,
          try: async () => {
            const job = await self.queue.getJob(jobId)
            if (job) await job.remove()
          },
        }),
      )
    })
  }

  enqueueBankTransferApprovedEmail(
    payload: BankTransferApprovedEmailJob,
  ): Effect.Effect<void, QueueError, never> {
    const self = this

    return Effect.gen(function* (_) {
      yield* _(
        Effect.tryPromise({
          catch: makeQueueError,
          try: () =>
            self.queue.add(
              EMAIL_JOB_NAMES.BANK_TRANSFER_APPROVED_NOTIFICATION,
              payload,
            ),
        }),
      )
    })
  }

  enqueueBankTransferRejectedEmail(
    payload: BankTransferRejectedEmailJob,
  ): Effect.Effect<void, QueueError, never> {
    const self = this

    return Effect.gen(function* (_) {
      yield* _(
        Effect.tryPromise({
          catch: makeQueueError,
          try: () =>
            self.queue.add(
              EMAIL_JOB_NAMES.BANK_TRANSFER_REJECTED_NOTIFICATION,
              payload,
            ),
        }),
      )
    })
  }

  enqueueEnrollmentApprovedEmail(
    payload: EnrollmentApprovedEmailJob,
  ): Effect.Effect<void, QueueError, never> {
    const self = this

    return Effect.gen(function* (_) {
      yield* _(
        Effect.tryPromise({
          catch: makeQueueError,
          try: () =>
            self.queue.add(
              EMAIL_JOB_NAMES.ENROLLMENT_APPROVED_NOTIFICATION,
              payload,
            ),
        }),
      )
    })
  }

  enqueueFollowUpSessionReminder(
    payload: FollowUpSessionReminderEmailJob,
    delayMs: number,
    jobId: string,
  ): Effect.Effect<void, QueueError, never> {
    const self = this

    return Effect.gen(function* (_) {
      yield* _(
        Effect.tryPromise({
          catch: makeQueueError,
          try: () =>
            self.queue.add(
              EMAIL_JOB_NAMES.FOLLOW_UP_SESSION_REMINDER,
              payload,
              { delay: delayMs, jobId },
            ),
        }),
      )
    })
  }

  enqueueInvitationEmail(
    payload: InvitationEmailJob,
  ): Effect.Effect<void, QueueError, never> {
    const self = this

    return Effect.gen(function* (_) {
      yield* _(
        Effect.tryPromise({
          catch: makeQueueError,
          try: () => self.queue.add(EMAIL_JOB_NAMES.USER_INVITATION, payload),
        }),
      )
    })
  }

  enqueueNewUserEmailJob(
    payload: NewUserEmailJob,
  ): Effect.Effect<void, QueueError, never> {
    const self = this

    return Effect.gen(function* (_) {
      yield* _(
        Effect.tryPromise({
          catch: makeQueueError,
          try: () =>
            self.queue.add(
              EMAIL_JOB_NAMES.USER_WELCOME_AND_CONFIRMATION,
              payload,
            ),
        }),
      )
    })
  }

  enqueuePaymentApprovedEmail(
    payload: PaymentApprovedEmailJob,
  ): Effect.Effect<void, QueueError, never> {
    const self = this

    return Effect.gen(function* (_) {
      yield* _(
        Effect.tryPromise({
          catch: makeQueueError,
          try: () =>
            self.queue.add(EMAIL_JOB_NAMES.PAYMENT_APPROVED_RECEIPT, payload),
        }),
      )
    })
  }

  enqueuePaymentRejectedEmail(
    payload: PaymentRejectedEmailJob,
  ): Effect.Effect<void, QueueError, never> {
    const self = this

    return Effect.gen(function* (_) {
      yield* _(
        Effect.tryPromise({
          catch: makeQueueError,
          try: () =>
            self.queue.add(
              EMAIL_JOB_NAMES.PAYMENT_REJECTED_NOTIFICATION,
              payload,
            ),
        }),
      )
    })
  }

  enqueueSubscriptionActivatedEmail(
    payload: SubscriptionActivatedEmailJob,
  ): Effect.Effect<void, QueueError, never> {
    const self = this

    return Effect.gen(function* (_) {
      yield* _(
        Effect.tryPromise({
          catch: makeQueueError,
          try: () =>
            self.queue.add(
              EMAIL_JOB_NAMES.SUBSCRIPTION_ACTIVATED_NOTIFICATION,
              payload,
            ),
        }),
      )
    })
  }

  enqueueVoucherApprovedEmail(
    payload: VoucherApprovedEmailJob,
  ): Effect.Effect<void, QueueError, never> {
    const self = this

    return Effect.gen(function* (_) {
      yield* _(
        Effect.tryPromise({
          catch: makeQueueError,
          try: () =>
            self.queue.add(
              EMAIL_JOB_NAMES.VOUCHER_APPROVED_NOTIFICATION,
              payload,
            ),
        }),
      )
    })
  }

  enqueueVoucherCodeEmail(
    payload: VoucherCodeEmailJob,
  ): Effect.Effect<void, QueueError, never> {
    const self = this

    return Effect.gen(function* (_) {
      yield* _(
        Effect.tryPromise({
          catch: makeQueueError,
          try: () =>
            self.queue.add(EMAIL_JOB_NAMES.VOUCHER_CODE_DELIVERY, payload),
        }),
      )
    })
  }

  enqueueVoucherRejectedEmail(
    payload: VoucherRejectedEmailJob,
  ): Effect.Effect<void, QueueError, never> {
    const self = this

    return Effect.gen(function* (_) {
      yield* _(
        Effect.tryPromise({
          catch: makeQueueError,
          try: () =>
            self.queue.add(
              EMAIL_JOB_NAMES.VOUCHER_REJECTED_NOTIFICATION,
              payload,
            ),
        }),
      )
    })
  }
}
