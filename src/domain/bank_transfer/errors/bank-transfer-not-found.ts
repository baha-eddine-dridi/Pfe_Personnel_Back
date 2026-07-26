import { Data } from "effect"

export class BankTransferNotFoundError extends Data.TaggedError(
  "BankTransferNotFoundError",
)<{
  readonly bankTransferRequestId: string
}> {}
