import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose"
import mongoose, { Types } from "mongoose"

import { Cohort } from "./cohort"

@Schema({
  _id: true,
  collection: "follow_up_sessions",
  timestamps: true,
})
export class FollowUpSession {
  @Prop({ type: Types.ObjectId })
  _id: Types.ObjectId

  @Prop({ required: false, type: String })
  calendarEventId?: string

  @Prop({ ref: "cohorts", required: true, type: Types.ObjectId })
  cohort: Cohort

  @Prop({ default: mongoose.now(), type: Date })
  createdAt: Date

  @Prop({ required: false, type: Date })
  deletedAt?: Date

  @Prop({ required: false, type: Date })
  endAt?: Date

  @Prop({ required: false, type: String })
  meetingLink?: string

  @Prop({ ref: "modules", required: false, type: Types.ObjectId })
  modulePrerequisite?: Types.ObjectId

  @Prop({ default: false, type: Boolean })
  replayAvailable: boolean

  @Prop({ required: false, type: String })
  replayUrl?: string

  @Prop({ required: true, type: Date })
  scheduledAt: Date

  @Prop({
    enum: ["scheduled", "completed", "cancelled"],
    required: true,
    type: String,
  })
  status: string

  @Prop({ required: true, type: String })
  title: string

  @Prop({ default: mongoose.now(), type: Date })
  updatedAt: Date
}

export const FollowUpSessionSchema =
  SchemaFactory.createForClass(FollowUpSession)
export const FollowUpSessionModel = mongoose.model(
  "follow_up_sessions",
  FollowUpSessionSchema,
)
