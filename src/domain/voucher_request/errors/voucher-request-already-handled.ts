import { Data } from "effect"

export class VoucherRequestAlreadyHandled extends Data.TaggedError(
  "VoucherRequestAlreadyHandled",
) {}
