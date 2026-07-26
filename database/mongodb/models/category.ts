import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose"
import mongoose, { Types } from "mongoose"

@Schema({
  _id: true,
  collection: "categories",
  timestamps: true,
})
export class Category {
  @Prop({ type: Types.ObjectId })
  _id: Types.ObjectId

  @Prop({ required: true, trim: true, type: String, unique: true })
  title: string

  @Prop({ default: 0, min: 0, type: Number })
  totalCourses: number
}

export const CategorySchema = SchemaFactory.createForClass(Category)
export const CategoryModel = mongoose.model("categories", CategorySchema)
