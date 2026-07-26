import { Data } from "effect"

export class AccountSuspendedError extends Data.TaggedError(
  "AccountSuspendedError",
) {}
