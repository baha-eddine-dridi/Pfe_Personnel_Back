import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose"
import mongoose, { Types } from "mongoose"

import { Cohort } from "./cohort"
import { Lesson } from "./lesson"
import { Module } from "./module"
import { Subscription } from "./subscription"
import { User } from "./user"

@Schema({
  collection: "enrollments",
  timestamps: true,
})
export class Enrollment {
  @Prop({ ref: "cohorts", required: true, type: Types.ObjectId })
  cohort: Cohort

  @Prop({ default: 0, required: true, type: Number })
  completedLessonsCount: number

  @Prop({ default: mongoose.now(), type: Date })
  createdAt: Date

  @Prop({ required: false, type: Date })
  deletedAt?: Date

  @Prop({ default: mongoose.now(), type: Date })
  enrolledAt: Date

  @Prop({ ref: "lessons", required: false, type: Types.ObjectId })
  lessonProgressPointer?: Lesson

  @Prop({ ref: "modules", required: false, type: Types.ObjectId })
  moduleProgressPointer?: Module

  @Prop({ required: true, type: Number })
  score: number

  @Prop({ ref: "users", required: true, type: Types.ObjectId })
  student: User

  @Prop({ ref: "subscriptions", required: true, type: Types.ObjectId })
  subscription: Subscription

  @Prop({ default: mongoose.now(), type: Date })
  updatedAt: Date
}

export const EnrollmentSchema = SchemaFactory.createForClass(Enrollment)
export const EnrollmentModel = mongoose.model("enrollments", EnrollmentSchema)
