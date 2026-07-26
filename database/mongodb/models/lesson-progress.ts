import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose"
import mongoose, { Types } from "mongoose"

import { Cohort } from "./cohort"
import { Course } from "./course"
import { Lesson } from "./lesson"
import { User } from "./user"

@Schema({
  collection: "lessonProgress",
  timestamps: true,
})
export class LessonProgress {
  @Prop({ ref: "cohorts", required: true, type: Types.ObjectId })
  cohort: Cohort

  @Prop({ required: false, type: Date })
  completedAt?: Date

  @Prop({ default: 0, required: true, type: Number })
  completedQuestionsCount: number

  @Prop({ ref: "courses", required: true, type: Types.ObjectId })
  course: Course

  @Prop({ default: mongoose.now(), type: Date })
  createdAt: Date

  @Prop({ ref: "lessons", required: true, type: Types.ObjectId })
  lesson: Lesson

  @Prop({ default: 0, required: true, type: Number })
  score: number

  @Prop({ default: mongoose.now(), type: Date })
  startedAt: Date

  @Prop({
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

export const lessonProgressSchema = SchemaFactory.createForClass(LessonProgress)
export const lessonProgressModel = mongoose.model(
  "lessonProgress",
  lessonProgressSchema,
)
