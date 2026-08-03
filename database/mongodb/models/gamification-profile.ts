import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose"
import mongoose, { HydratedDocument, Types } from "mongoose"

import { User } from "./user"

export type GamificationBadgeCode =
  | "starter"
  | "quiz_master"
  | "wellbeing_aware"
  | "python_basics"

export type GamificationProfileDocument = HydratedDocument<GamificationProfile>

@Schema({
  collection: "gamificationProfiles",
  timestamps: true,
})
export class GamificationProfile {
  @Prop({ default: [], type: [String] })
  badges: GamificationBadgeCode[]

  @Prop({ default: mongoose.now(), type: Date })
  createdAt: Date

  @Prop({ default: 1, required: true, type: Number })
  level: number

  @Prop({ default: 0, required: true, type: Number })
  streakDays: number

  @Prop({ default: 0, required: true, type: Number })
  totalXp: number

  @Prop({ ref: "users", required: true, type: Types.ObjectId, unique: true })
  student: User

  @Prop({ default: mongoose.now(), type: Date })
  updatedAt: Date
}

export const GamificationProfileSchema = SchemaFactory.createForClass(GamificationProfile)
GamificationProfileSchema.index({ student: 1 }, { unique: true })
