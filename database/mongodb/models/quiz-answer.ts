import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose"
import mongoose, { Types } from "mongoose"

import { Cohort } from "./cohort"
import { Course } from "./course"
import { Lesson } from "./lesson"
import { QuizQuestion } from "./quiz-question"
import { User } from "./user"

@Schema({
  collection: "quizAnswers",
  timestamps: true,
})
export class QuizAnswer {
  @Prop([{ required: true, type: Number }])
  answer: Array<number>

  @Prop({ default: mongoose.now(), type: Date })
  answeredAt: Date

  @Prop({ ref: "cohorts", required: true, type: Types.ObjectId })
  cohort: Cohort

  @Prop({ ref: "courses", required: true, type: Types.ObjectId })
  course: Course

  @Prop({ default: mongoose.now(), type: Date })
  createdAt: Date

  @Prop({ ref: "lessons", required: true, type: Types.ObjectId })
  lesson: Lesson

  @Prop({ ref: "quizQuestions", required: true, type: Types.ObjectId })
  question: QuizQuestion

  @Prop({ required: true, type: Number })
  score: number

  @Prop({
    enum: ["correct", "wrong", "partial"],
    required: true,
    type: String,
  })
  status: string

  @Prop({ ref: "users", required: true, type: Types.ObjectId })
  student: User

  @Prop({ default: mongoose.now(), type: Date })
  updatedAt: Date
}

export const QuizAnswerSchema = SchemaFactory.createForClass(QuizAnswer)
export const QuizAnswerModel = mongoose.model("quiz_answers", QuizAnswerSchema)
