import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose"
import mongoose, { Types } from "mongoose"

import { Subscription } from "./subscription"

@Schema({
  collection: "bank_transfers",
  timestamps: true,
})
export class BankTransfer {
  @Prop({ required: true, type: String })
  bankTransferDocumentURL: string

  @Prop({ default: mongoose.now(), type: Date })
  createdAt: Date

  @Prop({ required: false, type: Date })
  deletedAt?: Date

  @Prop({ required: false, type: Date })
  reviewedAt?: Date

  @Prop({
    enum: ["pending", "rejected", "accepted"],
    required: true,
    type: String,
  })
  status: string

  @Prop({ default: mongoose.now(), type: Date })
  submittedAt: Date

  @Prop({ ref: "subscriptions", required: true, type: Types.ObjectId })
  subscription: Subscription

  @Prop({ default: mongoose.now(), type: Date })
  updatedAt: Date
}

export const BankTransferSchema = SchemaFactory.createForClass(BankTransfer)
export const BankTransferModel = mongoose.model(
  "bank_transfers",
  BankTransferSchema,
)
