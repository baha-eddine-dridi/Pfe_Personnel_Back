import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose"
import mongoose, { HydratedDocument, Types } from "mongoose"

import { Course } from "./course"
import { Lesson } from "./lesson"
import { Module } from "./module"
import { User } from "./user"

export type GamificationEventType =
  | "lesson_completed"
  | "quiz_passed"
  | "wellbeing_submitted"
  | "badge_unlocked"

export type GamificationEventDocument = HydratedDocument<GamificationEvent>

@Schema({
  collection: "gamificationEvents",
  timestamps: true,
})
export class GamificationEvent {
  @Prop({ ref: "courses", required: false, type: Types.ObjectId })
  course?: Course

  @Prop({ default: mongoose.now(), type: Date })
  createdAt: Date

  @Prop({ ref: "lessons", required: false, type: Types.ObjectId })
  lesson?: Lesson

  @Prop({ ref: "modules", required: false, type: Types.ObjectId })
  module?: Module

  @Prop({ required: false, type: String })
  note?: string

  @Prop({ required: true, type: String })
  referenceKey: string

  @Prop({ ref: "users", required: true, type: Types.ObjectId })
  student: User

  @Prop({ enum: ["lesson_completed", "quiz_passed", "wellbeing_submitted", "badge_unlocked"], required: true, type: String })
  type: GamificationEventType

  @Prop({ default: mongoose.now(), type: Date })
  updatedAt: Date

  @Prop({ required: true, type: Number })
  xp: number
}

export const GamificationEventSchema = SchemaFactory.createForClass(GamificationEvent)
GamificationEventSchema.index({ referenceKey: 1, student: 1, type: 1 }, { unique: true })
GamificationEventSchema.index({ student: 1, createdAt: -1 })
