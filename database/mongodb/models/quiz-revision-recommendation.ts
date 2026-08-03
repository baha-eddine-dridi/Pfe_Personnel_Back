import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose"
import mongoose, { Types } from "mongoose"

import { Course } from "./course"
import { Lesson } from "./lesson"
import { User } from "./user"

export type RecommendationPriority = "high" | "low" | "medium"

@Schema({
  collection: "quizRevisionRecommendations",
  timestamps: true,
})
export class QuizRevisionRecommendation {
  @Prop({ default: true, type: Boolean })
  active: boolean

  @Prop({ default: 0, type: Number })
  confidence: number

  @Prop([{ required: true, type: String }])
  concepts: string[]

  @Prop({ ref: "courses", required: true, type: Types.ObjectId })
  course: Course

  @Prop({ default: mongoose.now(), type: Date })
  createdAt: Date

  @Prop({ ref: "lessons", required: true, type: Types.ObjectId })
  lesson: Lesson

  @Prop({ required: true, type: String })
  lessonTitle: string

  @Prop({ enum: ["high", "low", "medium"], required: true, type: String })
  priority: RecommendationPriority

  @Prop({ required: true, type: String })
  reason: string

  @Prop([{ required: true, type: Types.ObjectId }])
  sourceQuestionIds: Types.ObjectId[]

  @Prop({ default: "heuristic", type: String })
  source: string

  @Prop({ ref: "users", required: true, type: Types.ObjectId })
  student: User

  @Prop({ default: mongoose.now(), type: Date })
  updatedAt: Date

  @Prop({ default: 1, type: Number })
  wrongAnswersCount: number
}

export const QuizRevisionRecommendationSchema =
  SchemaFactory.createForClass(QuizRevisionRecommendation)

QuizRevisionRecommendationSchema.index({ active: 1, student: 1, updatedAt: -1 })
QuizRevisionRecommendationSchema.index({ lesson: 1, student: 1 }, { unique: true })
