import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose"
import mongoose, { Types } from "mongoose"

import { Cohort } from "./cohort"
import { User } from "./user"

@Schema({
  collection: "cohort_instructors",
  timestamps: true,
})
export class CohortInstructor {
  @Prop({ default: mongoose.now(), type: Date })
  assignedAt: Date

  @Prop({ ref: Cohort.name, required: true, type: Types.ObjectId })
  cohort: Cohort

  @Prop({ default: mongoose.now(), type: Date })
  createdAt: Date

  @Prop({ required: false, type: Date })
  deletedAt?: Date

  @Prop({ ref: User.name, required: true, type: Types.ObjectId })
  instructor: User

  @Prop({ default: mongoose.now(), type: Date })
  updatedAt: Date
}

export const CohortInstructorSchema =
  SchemaFactory.createForClass(CohortInstructor)

CohortInstructorSchema.index({ cohort: 1, instructor: 1 }, { unique: true })

export const CohortInstructorModel = mongoose.model(
  "cohort_instructors",
  CohortInstructorSchema,
)
