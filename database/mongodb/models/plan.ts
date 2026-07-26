import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose"
import mongoose, { Types } from "mongoose"

@Schema({
  _id: true,
  collection: "plans",
  timestamps: true,
})
export class Plan {
  @Prop({ type: Types.ObjectId })
  _id: Types.ObjectId

  @Prop({ default: true, type: Boolean })
  active: boolean

  @Prop({ default: 0, required: true, type: Number })
  aiDailyCredits: number

  @Prop({ required: true, type: Number })
  aiMaxOutputTokens: number

  @Prop({ required: true, type: Number })
  aiMonthlyCredits: number

  @Prop({ required: true, type: Number })
  aiQuestionsPerLesson: number

  @Prop({ required: true, type: String, unique: true })
  code: string

  @Prop({ default: Date.now, type: Date })
  createdAt: Date

  @Prop({ required: false, type: String })
  description?: string

  @Prop({ required: true, type: String })
  name: string

  @Prop({ default: 0, min: 0, type: Number })
  price: number

  @Prop({ default: 0, type: Number })
  sortOrder: number

  @Prop({ default: Date.now, type: Date })
  updatedAt: Date
}

export const PlanSchema = SchemaFactory.createForClass(Plan)
export const PlanModel = mongoose.model("plans", PlanSchema)
