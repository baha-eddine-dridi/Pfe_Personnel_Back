export type SubscriptionAutoEnrollJob = {
  cohortId: string
  subscriptionId: string
  userId: string
}

export type SubscriptionJobPayload = SubscriptionAutoEnrollJob

export const SUBSCRIPTION_QUEUE = "subscription" as const

export const SUBSCRIPTION_JOB_NAMES = {
  AUTO_ENROLL_STUDENT: "auto_enroll_student",
} as const
