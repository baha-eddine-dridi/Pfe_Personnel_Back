import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose"
import mongoose, { HydratedDocument, Types } from "mongoose"

import { User } from "../../../src/domain/user/user"
import { Course } from "./course"
import { Plan } from "./plan"

export type VoucherRequestDocument = HydratedDocument<VoucherRequest>

@Schema({
  _id: true,
  collection: "voucherRequests",
  timestamps: false,
})
export class VoucherRequest {
  @Prop({ type: Types.ObjectId })
  _id: Types.ObjectId

  @Prop({ ref: "courses", required: true, type: Types.ObjectId })
  course: Course

  @Prop({ required: false, type: Date })
  deletedAt?: Date

  @Prop({ required: false, type: Date })
  handledAt?: Date

  @Prop({ ref: "plans", required: false, type: Types.ObjectId })
  plan?: Plan

  @Prop({ required: true, type: Date })
  requestedAt: Date

  @Prop({
    enum: ["pending", "approved", "rejected"],
    required: true,
    type: String,
  })
  status: string

  @Prop({ ref: "users", required: true, type: Types.ObjectId })
  student: User
}

export const VoucherRequestSchema = SchemaFactory.createForClass(VoucherRequest)
export const VoucherRequestModel = mongoose.model(
  "voucherRequests",
  VoucherRequestSchema,
)
