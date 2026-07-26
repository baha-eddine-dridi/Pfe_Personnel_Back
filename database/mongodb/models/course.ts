import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose"
import mongoose, { Types } from "mongoose"

import { Category } from "./category"

@Schema({
  _id: true,
  collection: "courses",
  timestamps: true,
})
export class Course {
  @Prop({ type: Types.ObjectId })
  _id: Types.ObjectId

  @Prop({ ref: "categories", required: true, type: Types.ObjectId })
  category: Category

  @Prop({ required: true, type: String })
  coverURL: string

  @Prop({ default: mongoose.now(), type: Date })
  createdAt: Date

  @Prop({ required: false, type: Date })
  deletedAt?: Date

  @Prop({ required: true, type: String })
  descriptionURL: string

  @Prop({ default: 0, type: Number })
  enrollmentsCount: number

  @Prop({ default: 0, type: Number })
  lessonsCount: number

  @Prop({ default: 0, type: Number })
  modulesCount: number

  @Prop({ default: 0, min: 0, type: Number })
  price: number

  @Prop({ default: 0, max: 5, min: 0, type: Number })
  rate: number

  @Prop({
    default: "published",
    enum: ["draft", "published"],
    type: String,
  })
  status: "draft" | "published"

  @Prop({ required: true, type: String })
  title: string

  @Prop({ default: mongoose.now(), type: Date })
  updatedAt: Date
}

export const CourseSchema = SchemaFactory.createForClass(Course)
export const CourseModel = mongoose.model("courses", CourseSchema)
