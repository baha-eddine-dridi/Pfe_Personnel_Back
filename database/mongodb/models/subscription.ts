import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose"
import mongoose, { Types } from "mongoose"

import { Course } from "./course"
import { Plan } from "./plan"
import { User } from "./user"

@Schema({
  _id: true,
  collection: "subscriptions",
  timestamps: true,
})
export class Subscription {
  @Prop({ type: Types.ObjectId })
  _id: Types.ObjectId

  @Prop({ ref: "courses", required: true, type: Types.ObjectId })
  course: Course

  @Prop({ default: mongoose.now(), type: Date })
  createdAt: Date

  @Prop({ required: false, type: Date })
  deletedAt?: Date

  @Prop({ ref: "plans", required: false, type: Types.ObjectId })
  plan?: Plan

  @Prop({ ref: "users", required: true, type: Types.ObjectId })
  student: User

  @Prop({
    enum: ["voucher", "bankTransfer"],
    required: true,
    type: String,
  })
  subscriptionType: string

  @Prop({ default: mongoose.now(), type: Date })
  updatedAt: Date
}

export const SubscriptionSchema = SchemaFactory.createForClass(Subscription)
export const SubscriptionModel = mongoose.model(
  "subscriptions",
  SubscriptionSchema,
)
