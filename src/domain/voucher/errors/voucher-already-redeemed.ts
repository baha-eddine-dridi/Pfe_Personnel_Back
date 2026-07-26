import { Data } from "effect"

export class VoucherAlreadyRedeemed extends Data.TaggedError(
  "VoucherAlreadyRedeemed",
) {}
