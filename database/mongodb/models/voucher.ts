import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose"
import mongoose, { Types } from "mongoose"

import { Subscription } from "./subscription"

@Schema({
  collection: "vouchers",
  timestamps: true,
})
export class Voucher {
  @Prop({ required: true, type: String, unique: true })
  code: string

  @Prop({ default: mongoose.now(), required: true, type: Date })
  generatedAt: Date

  @Prop({ required: false, type: Date })
  redeemedAt?: Date

  @Prop({
    enum: ["pending", "redeemed"],
    required: true,
    type: String,
  })
  status: string

  @Prop({ ref: "subscriptions", required: true, type: Types.ObjectId })
  subscription: Subscription

  @Prop({ ref: "voucher_requests", required: false, type: Types.ObjectId })
  voucherRequest?: Types.ObjectId
}

export const VoucherSchema = SchemaFactory.createForClass(Voucher)
export const VoucherModel = mongoose.model("vouchers", VoucherSchema)
