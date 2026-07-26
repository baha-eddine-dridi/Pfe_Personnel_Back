import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose"
import mongoose, { Types } from "mongoose"

import { Lesson } from "./lesson"
import { User } from "./user"

@Schema({
  _id: true,
  collection: "aiInteractions",
  timestamps: true,
})
export class AiInteraction {
  @Prop({ type: Types.ObjectId })
  _id: Types.ObjectId

  @Prop({ required: true, type: String })
  contentUrl: string

  @Prop({ default: mongoose.now(), type: Date })
  createdAt: Date

  @Prop({ ref: "lessons", required: true, type: Types.ObjectId })
  lesson: Lesson

  @Prop({ required: true, type: String })
  question: string

  @Prop({
    enum: ["completed", "invalid_json", "error"],
    required: true,
    type: String,
  })
  status: string

  @Prop({ default: mongoose.now(), type: Date })
  updatedAt: Date

  @Prop({ ref: "users", required: true, type: Types.ObjectId })
  user: User
}

export const AiInteractionSchema = SchemaFactory.createForClass(AiInteraction)
export const AiInteractionModel = mongoose.model(
  "aiInteractions",
  AiInteractionSchema,
)
