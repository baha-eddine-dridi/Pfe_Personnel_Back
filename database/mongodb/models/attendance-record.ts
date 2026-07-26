import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose"
import mongoose, { Types } from "mongoose"

import { FollowUpSession } from "./follow-up-session"
import { User } from "./user"

@Schema({
  _id: true,
  collection: "attendance_records",
  timestamps: true,
})
export class AttendanceRecord {
  @Prop({ type: Types.ObjectId })
  _id: Types.ObjectId

  @Prop({ default: mongoose.now(), type: Date })
  createdAt: Date

  @Prop({ ref: "follow_up_sessions", required: true, type: Types.ObjectId })
  followUpSession: FollowUpSession

  @Prop({ required: true, type: Date })
  markedAt: Date

  @Prop({
    enum: ["present", "absent"],
    required: true,
    type: String,
  })
  status: string

  @Prop({ ref: "users", required: true, type: Types.ObjectId })
  student: User
}

export const AttendanceRecordSchema =
  SchemaFactory.createForClass(AttendanceRecord)
export const AttendanceRecordModel = mongoose.model(
  "attendance_records",
  AttendanceRecordSchema,
)
