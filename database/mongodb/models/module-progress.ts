import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose"
import mongoose, { Types } from "mongoose"

import { Cohort } from "./cohort"
import { Course } from "./course"
import { Lesson } from "./lesson"
import { Module } from "./module"
import { User } from "./user"

@Schema({
  collection: "moduleProgress",
  timestamps: true,
})
export class ModuleProgress {
  @Prop({ ref: "cohorts", required: true, type: Types.ObjectId })
  cohort: Cohort

  @Prop({ required: false, type: Date })
  completedAt?: Date

  @Prop({ default: 0, required: true, type: Number })
  completedLessonsCount: number

  @Prop({ ref: "courses", required: true, type: Types.ObjectId })
  course: Course

  @Prop({ default: mongoose.now(), type: Date })
  createdAt: Date

  @Prop({ ref: "lessons", required: false, type: Types.ObjectId })
  lessonProgressPointer?: Lesson

  @Prop({ ref: "modules", required: true, type: Types.ObjectId })
  module: Module

  @Prop({ default: 0, required: true, type: Number })
  score: number

  @Prop({ default: mongoose.now(), type: Date })
  startedAt: Date

  @Prop({
    default: "started",
    enum: ["started", "completed"],
    required: true,
    type: String,
  })
  status: string

  @Prop({ ref: "users", required: true, type: Types.ObjectId })
  student: User

  @Prop({ default: mongoose.now(), type: Date })
  updatedAt: Date
}

export const ModuleProgressSchema = SchemaFactory.createForClass(ModuleProgress)
export const ModuleProgressModel = mongoose.model(
  "moduleProgress",
  ModuleProgressSchema,
)
