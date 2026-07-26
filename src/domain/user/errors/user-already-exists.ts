import { Data } from "effect"

export class UserAlreadyExistsError extends Data.TaggedError(
  "UserAlreadyExistsError",
)<{
  readonly email: string
}> {}
