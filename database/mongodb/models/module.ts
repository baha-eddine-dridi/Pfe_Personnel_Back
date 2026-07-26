import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose"
import mongoose, { Types } from "mongoose"

import { Course } from "./course"

@Schema({
  _id: true,
  collection: "modules",
  timestamps: true,
})
export class Module {
  @Prop({ type: Types.ObjectId })
  _id: Types.ObjectId

  @Prop({ ref: "courses", required: true, type: Types.ObjectId })
  course: Course

  @Prop({ default: mongoose.now(), type: Date })
  createdAt: Date

  @Prop({ required: false, type: Date })
  deletedAt?: Date

  @Prop({ default: 0, type: Number })
  lessonsCount: number

  @Prop({ ref: "modules", required: false, type: Types.ObjectId })
  nextModule?: Module

  @Prop({ ref: "modules", required: false, type: Types.ObjectId })
  previousModule?: Module

  @Prop({ required: true, type: String })
  title: string

  @Prop({ default: mongoose.now(), type: Date })
  updatedAt: Date
}

export const ModuleSchema = SchemaFactory.createForClass(Module)
export const ModuleModel = mongoose.model("modules", ModuleSchema)
