import { Data } from "effect"

export class BankTransferAlreadyReviewedError extends Data.TaggedError(
  "BankTransferAlreadyReviewedError",
)<{
  readonly bankTransferRequestId: string
  readonly currentDecision: string
}> {}
