export type BankTransferApprovedEmailJob = {
  courseTitle: string
  email: string
  fullName: string
}

export type BankTransferRejectedEmailJob = {
  courseTitle: string
  email: string
  fullName: string
}

export type EmailJobPayload =
  | BankTransferApprovedEmailJob
  | BankTransferRejectedEmailJob
  | EnrollmentApprovedEmailJob
  | FollowUpSessionReminderEmailJob
  | InvitationEmailJob
  | NewUserEmailJob
  | PaymentApprovedEmailJob
  | PaymentRejectedEmailJob
  | SubscriptionActivatedEmailJob
  | VoucherApprovedEmailJob
  | VoucherCodeEmailJob
  | VoucherRejectedEmailJob

export type EnrollmentApprovedEmailJob = {
  cohortId: string
  email: string
  enrollmentId: string
  fullName: string
}

export type FollowUpSessionReminderEmailJob = {
  cohortId: string
  email: string
  fullName: string
  meetingLink?: string
  scheduledAt: string
  sessionId: string
  sessionTitle: string
}

export type InvitationEmailJob = {
  email: string
  invitationId: string
  role: string
}

export type NewUserEmailJob = {
  email: string
  fullName: string
  userId: string
}

export type PaymentApprovedEmailJob = {
  email: string
  fullName: string
  paymentId: string
  subscriptionId: string
}

export type PaymentRejectedEmailJob = {
  email: string
  fullName: string
  paymentId: string
  subscriptionId: string
}

export type SubscriptionActivatedEmailJob = {
  cohortId: string
  courseTitle?: string
  email: string
  fullName: string
  subscriptionId: string
}

export type VoucherApprovedEmailJob = {
  courseTitle: string
  email: string
  fullName: string
  voucherCode: string
}

export type VoucherCodeEmailJob = {
  email: string
  fullName: string
  voucherCode: string
  voucherId: string
}

export type VoucherRejectedEmailJob = {
  courseTitle: string
  email: string
  fullName: string
}

export const EMAIL_JOB_NAMES = {
  BANK_TRANSFER_APPROVED_NOTIFICATION: "bank_transfer_approved_notification",
  BANK_TRANSFER_REJECTED_NOTIFICATION: "bank_transfer_rejected_notification",
  ENROLLMENT_APPROVED_NOTIFICATION: "enrollment_approved_notification",
  FOLLOW_UP_SESSION_REMINDER: "follow_up_session_reminder",
  PAYMENT_APPROVED_RECEIPT: "payment_approved_receipt",
  PAYMENT_REJECTED_NOTIFICATION: "payment_rejected_notification",
  SUBSCRIPTION_ACTIVATED_NOTIFICATION: "subscription_activated_notification",
  USER_INVITATION: "user_invitation",
  USER_WELCOME_AND_CONFIRMATION: "user_welcome_and_confirmation",
  VOUCHER_APPROVED_NOTIFICATION: "voucher_approved_notification",
  VOUCHER_CODE_DELIVERY: "voucher_code_delivery",
  VOUCHER_REJECTED_NOTIFICATION: "voucher_rejected_notification",
} as const
