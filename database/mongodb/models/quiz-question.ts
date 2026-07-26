import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose"
import mongoose, { Types } from "mongoose"

import { Lesson } from "./lesson"

@Schema({
  _id: true,
  collection: "quizQuestions",
  timestamps: true,
})
export class QuizQuestion {
  @Prop({ type: Types.ObjectId })
  _id: Types.ObjectId

  @Prop({ default: mongoose.now(), type: Date })
  createdAt: Date

  @Prop({ required: false, type: Date })
  deletedAt?: Date

  @Prop([{ required: true, type: Number }])
  idealOptions: Array<number>

  @Prop({ ref: "lessons", required: true, type: Types.ObjectId })
  lesson: Lesson

  @Prop([{ required: true, type: String }])
  options: Array<string>

  @Prop({ required: false, type: Number })
  position?: number

  @Prop({ required: true, type: String })
  question: string

  @Prop({ required: true, type: Number })
  score: number

  @Prop({ default: mongoose.now(), type: Date })
  updatedAt: Date
}

export const QuizQuestionSchema = SchemaFactory.createForClass(QuizQuestion)
export const QuizQuestionModel = mongoose.model(
  "quizQuestions",
  QuizQuestionSchema,
)
