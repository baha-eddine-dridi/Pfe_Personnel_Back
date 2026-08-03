import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose"
import mongoose, { HydratedDocument, Types } from "mongoose"

import { User } from "./user"

export type WellbeingAssessmentDocument = HydratedDocument<WellbeingAssessment>

@Schema({
  _id: true,
  collection: "wellbeing_assessments",
  timestamps: true,
})
export class WellbeingAssessment {
  @Prop({ required: true, type: Object })
  analysisResult: Record<string, unknown>

  @Prop({ default: mongoose.now(), type: Date })
  createdAt: Date

  @Prop({ required: true, type: Object })
  responses: Record<string, unknown>

  @Prop({ required: true, type: String })
  source: string

  @Prop({ required: true, type: String })
  stressLevel: string

  @Prop({ default: mongoose.now(), type: Date })
  updatedAt: Date

  @Prop({ ref: "users", required: true, type: Types.ObjectId })
  user: Types.ObjectId

  @Prop({ required: true, type: String })
  weekKey: string
}

export const WellbeingAssessmentSchema =
  SchemaFactory.createForClass(WellbeingAssessment)

WellbeingAssessmentSchema.index({ user: 1, weekKey: 1 }, { unique: true })
