import { Data } from "effect"

export class VoucherRequestAlreadyExist extends Data.TaggedError(
  "VoucherRequestAlreadyExist",
) {}
