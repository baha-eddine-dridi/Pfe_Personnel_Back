import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose"
import mongoose, { Types } from "mongoose"

import { Course } from "./course"

@Schema({
  _id: true,
  collection: "cohorts",
  timestamps: true,
})
export class Cohort {
  @Prop({ type: Types.ObjectId })
  _id: Types.ObjectId

  @Prop({ ref: "courses", required: true, type: Types.ObjectId })
  course: Course

  @Prop({ default: mongoose.now(), type: Date })
  createdAt: Date

  @Prop({ required: false, type: Date })
  deletedAt?: Date

  @Prop({ required: false, type: Date })
  endDate?: Date

  @Prop({ default: 0, type: Number })
  instructorsCount: number

  @Prop({ required: true, type: String })
  name: string

  @Prop({ required: true, type: Date })
  startDate: Date

  @Prop({
    enum: ["ongoing", "finished", "incoming"],
    required: true,
    type: String,
  })
  status: string

  @Prop({ default: 0, type: Number })
  studentsCount: number

  @Prop({ default: mongoose.now(), type: Date })
  updatedAt: Date
}

export const CohortSchema = SchemaFactory.createForClass(Cohort)
export const CohortModel = mongoose.model("cohorts", CohortSchema)
