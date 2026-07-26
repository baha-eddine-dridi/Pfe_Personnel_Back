import { Processor, WorkerHost } from "@nestjs/bullmq"
import { Logger } from "@nestjs/common"
import { Job } from "bullmq"

import { AzureEmailService } from "./azure-email.service"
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

@Processor("email")
export class EmailJobProcessor extends WorkerHost {
  private readonly logger = new Logger(EmailJobProcessor.name)

  constructor(private readonly azureEmailService: AzureEmailService) {
    super()
  }

  async process(job: Job<EmailJobPayload>): Promise<void> {
    switch (job.name) {
      case EMAIL_JOB_NAMES.BANK_TRANSFER_APPROVED_NOTIFICATION:
        await this.handleBankTransferApprovedEmail(
          job as Job<BankTransferApprovedEmailJob>,
        )
        break
      case EMAIL_JOB_NAMES.BANK_TRANSFER_REJECTED_NOTIFICATION:
        await this.handleBankTransferRejectedEmail(
          job as Job<BankTransferRejectedEmailJob>,
        )
        break
      case EMAIL_JOB_NAMES.ENROLLMENT_APPROVED_NOTIFICATION:
        await this.handleEnrollmentApprovedEmail(
          job as Job<EnrollmentApprovedEmailJob>,
        )
        break
      case EMAIL_JOB_NAMES.FOLLOW_UP_SESSION_REMINDER:
        await this.handleFollowUpSessionReminderEmail(
          job as Job<FollowUpSessionReminderEmailJob>,
        )
        break
      case EMAIL_JOB_NAMES.PAYMENT_APPROVED_RECEIPT:
        await this.handlePaymentApprovedEmail(
          job as Job<PaymentApprovedEmailJob>,
        )
        break
      case EMAIL_JOB_NAMES.PAYMENT_REJECTED_NOTIFICATION:
        await this.handlePaymentRejectedEmail(
          job as Job<PaymentRejectedEmailJob>,
        )
        break
      case EMAIL_JOB_NAMES.SUBSCRIPTION_ACTIVATED_NOTIFICATION:
        await this.handleSubscriptionActivatedEmail(
          job as Job<SubscriptionActivatedEmailJob>,
        )
        break
      case EMAIL_JOB_NAMES.USER_INVITATION:
        await this.handleInvitationEmail(job as Job<InvitationEmailJob>)
        break
      case EMAIL_JOB_NAMES.USER_WELCOME_AND_CONFIRMATION:
        await this.handleNewUserEmail(job as Job<NewUserEmailJob>)
        break
      case EMAIL_JOB_NAMES.VOUCHER_APPROVED_NOTIFICATION:
        await this.handleVoucherApprovedEmail(
          job as Job<VoucherApprovedEmailJob>,
        )
        break
      case EMAIL_JOB_NAMES.VOUCHER_CODE_DELIVERY:
        await this.handleVoucherCodeEmail(job as Job<VoucherCodeEmailJob>)
        break
      case EMAIL_JOB_NAMES.VOUCHER_REJECTED_NOTIFICATION:
        await this.handleVoucherRejectedEmail(
          job as Job<VoucherRejectedEmailJob>,
        )
        break
      default:
        this.logger.warn(`Unknown email job name: ${job.name}`)
    }
  }

  private async handleBankTransferApprovedEmail(
    job: Job<BankTransferApprovedEmailJob>,
  ): Promise<void> {
    this.logger.log(
      `Processing bank transfer approval email for: ${job.data.email}`,
    )

    await this.azureEmailService.sendBankTransferApprovedEmail({
      courseTitle: job.data.courseTitle,
      email: job.data.email,
      fullName: job.data.fullName,
    })

    this.logger.log(`Bank transfer approval email sent to: ${job.data.email}`)
  }

  private async handleBankTransferRejectedEmail(
    job: Job<BankTransferRejectedEmailJob>,
  ): Promise<void> {
    this.logger.log(
      `Processing bank transfer rejection email for: ${job.data.email}`,
    )

    await this.azureEmailService.sendBankTransferRejectedEmail({
      courseTitle: job.data.courseTitle,
      email: job.data.email,
      fullName: job.data.fullName,
    })

    this.logger.log(`Bank transfer rejection email sent to: ${job.data.email}`)
  }

  private async handleEnrollmentApprovedEmail(
    job: Job<EnrollmentApprovedEmailJob>,
  ): Promise<void> {
    this.logger.log(
      `Processing enrollment approval email for: ${job.data.email}`,
    )

    await this.azureEmailService.sendEnrollmentApprovedEmail({
      cohortId: job.data.cohortId,
      email: job.data.email,
      enrollmentId: job.data.enrollmentId,
      fullName: job.data.fullName,
    })

    this.logger.log(`Enrollment approval email sent to: ${job.data.email}`)
  }

  private async handleFollowUpSessionReminderEmail(
    job: Job<FollowUpSessionReminderEmailJob>,
  ): Promise<void> {
    this.logger.log(
      `Processing follow-up session reminder for: ${job.data.email}`,
    )

    await this.azureEmailService.sendFollowUpSessionReminderEmail({
      email: job.data.email,
      fullName: job.data.fullName,
      meetingLink: job.data.meetingLink,
      scheduledAt: job.data.scheduledAt,
      sessionTitle: job.data.sessionTitle,
    })

    this.logger.log(`Follow-up session reminder sent to: ${job.data.email}`)
  }

  private async handleInvitationEmail(
    job: Job<InvitationEmailJob>,
  ): Promise<void> {
    this.logger.log(`Processing invitation email for: ${job.data.email}`)

    await this.azureEmailService.sendInvitationEmail({
      email: job.data.email,
      invitationId: job.data.invitationId,
      role: job.data.role,
    })

    this.logger.log(`Invitation email sent to: ${job.data.email}`)
  }

  private async handleNewUserEmail(job: Job<NewUserEmailJob>): Promise<void> {
    this.logger.log(`Processing welcome email for user: ${job.data.email}`)

    await this.azureEmailService.sendWelcomeEmail({
      email: job.data.email,
      fullName: job.data.fullName,
    })

    this.logger.log(`Welcome email sent to: ${job.data.email}`)
  }

  private async handlePaymentApprovedEmail(
    job: Job<PaymentApprovedEmailJob>,
  ): Promise<void> {
    this.logger.log(`Processing payment receipt email for: ${job.data.email}`)

    await this.azureEmailService.sendPaymentApprovedEmail({
      email: job.data.email,
      fullName: job.data.fullName,
      paymentId: job.data.paymentId,
      subscriptionId: job.data.subscriptionId,
    })

    this.logger.log(`Payment receipt email sent to: ${job.data.email}`)
  }

  private async handlePaymentRejectedEmail(
    job: Job<PaymentRejectedEmailJob>,
  ): Promise<void> {
    this.logger.log(`Processing payment rejection email for: ${job.data.email}`)

    await this.azureEmailService.sendPaymentRejectedEmail({
      email: job.data.email,
      fullName: job.data.fullName,
      paymentId: job.data.paymentId,
      subscriptionId: job.data.subscriptionId,
    })

    this.logger.log(`Payment rejection email sent to: ${job.data.email}`)
  }

  private async handleSubscriptionActivatedEmail(
    job: Job<SubscriptionActivatedEmailJob>,
  ): Promise<void> {
    this.logger.log(
      `Processing subscription activated email for: ${job.data.email}`,
    )

    await this.azureEmailService.sendSubscriptionActivatedEmail({
      cohortId: job.data.cohortId,
      courseTitle: job.data.courseTitle,
      email: job.data.email,
      fullName: job.data.fullName,
      subscriptionId: job.data.subscriptionId,
    })

    this.logger.log(`Subscription activated email sent to: ${job.data.email}`)
  }

  private async handleVoucherApprovedEmail(
    job: Job<VoucherApprovedEmailJob>,
  ): Promise<void> {
    this.logger.log(`Processing voucher approval email for: ${job.data.email}`)

    await this.azureEmailService.sendVoucherApprovedEmail({
      courseTitle: job.data.courseTitle,
      email: job.data.email,
      fullName: job.data.fullName,
      voucherCode: job.data.voucherCode,
    })

    this.logger.log(`Voucher approval email sent to: ${job.data.email}`)
  }

  private async handleVoucherCodeEmail(
    job: Job<VoucherCodeEmailJob>,
  ): Promise<void> {
    this.logger.log(
      `Processing voucher code delivery email for: ${job.data.email}`,
    )

    await this.azureEmailService.sendVoucherCodeEmail({
      email: job.data.email,
      fullName: job.data.fullName,
      voucherCode: job.data.voucherCode,
      voucherId: job.data.voucherId,
    })

    this.logger.log(`Voucher code email sent to: ${job.data.email}`)
  }

  private async handleVoucherRejectedEmail(
    job: Job<VoucherRejectedEmailJob>,
  ): Promise<void> {
    this.logger.log(`Processing voucher rejection email for: ${job.data.email}`)

    await this.azureEmailService.sendVoucherRejectedEmail({
      courseTitle: job.data.courseTitle,
      email: job.data.email,
      fullName: job.data.fullName,
    })

    this.logger.log(`Voucher rejection email sent to: ${job.data.email}`)
  }
}
