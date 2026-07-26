import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose"
import mongoose, { Types } from "mongoose"

import { Cohort } from "./cohort"
import { Course } from "./course"
import { User } from "./user"

@Schema({
  _id: true,
  collection: "waitlist",
  timestamps: true,
})
export class WaitList {
  @Prop({ type: Types.ObjectId })
  _id: Types.ObjectId

  @Prop({ ref: "cohorts", required: false, type: Types.ObjectId })
  cohort?: Cohort

  @Prop({ ref: "courses", required: true, type: Types.ObjectId })
  course: Course

  @Prop({ default: mongoose.now(), type: Date })
  createdAt: Date

  @Prop({ required: false, type: Date })
  deletedAt?: Date

  @Prop({ required: false, type: Date })
  handledAt?: Date

  @Prop({
    enum: ["pending", "fulfilled"],
    required: true,
    type: String,
  })
  status: string

  @Prop({ ref: "users", required: true, type: Types.ObjectId })
  student: User

  @Prop({ default: mongoose.now(), type: Date })
  updatedAt: Date
}

export const WaitlistSchema = SchemaFactory.createForClass(WaitList)
export const WaitlistModel = mongoose.model("waitlist", WaitlistSchema)
