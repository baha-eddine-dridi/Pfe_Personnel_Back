import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose"
import mongoose, { Types } from "mongoose"

import { Module } from "./module"

@Schema({
  _id: true,
  collection: "lessons",
  timestamps: true,
})
export class Lesson {
  @Prop({ type: Types.ObjectId })
  _id: Types.ObjectId

  /** Inline lesson content (markdown/code/text) for immediate display */
  @Prop({ required: false, type: String })
  content?: string

  /** Content type hint: 'video' | 'markdown' | 'code' | 'mixed' */
  @Prop({ required: false, type: String })
  contentType?: string

  /** Future: Azure Blob URL. For now, inline content used for display */
  @Prop({ required: true, type: String })
  contentURL: string

  @Prop({ default: mongoose.now(), type: Date })
  createdAt: Date

  @Prop({ required: false, type: Date })
  deletedAt?: Date

  @Prop({ ref: "modules", required: true, type: Types.ObjectId })
  module: Module

  @Prop({ ref: "lessons", required: false, type: Types.ObjectId })
  nextLesson?: Lesson

  @Prop({ ref: "lessons", required: false, type: Types.ObjectId })
  previousLesson?: Lesson

  @Prop({ default: 0, type: Number })
  questionsCount: number

  @Prop({ default: 0, required: true, type: Number })
  quizScore: number

  @Prop({ required: true, type: String })
  title: string

  @Prop({ default: mongoose.now(), type: Date })
  updatedAt: Date
}

export const LessonSchema = SchemaFactory.createForClass(Lesson)
export const LessonModel = mongoose.model("lessons", LessonSchema)
