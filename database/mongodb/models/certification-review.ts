import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose"
import mongoose, { HydratedDocument, Types } from "mongoose"

import { Cohort } from "./cohort"
import { Course } from "./course"
import { User } from "./user"

export type CertificationReviewDocument = HydratedDocument<CertificationReview>

export type CertificationReviewStatus =
  | "ready_for_review"
  | "approved"
  | "rejected"

@Schema({
  _id: true,
  collection: "certification_reviews",
  timestamps: true,
})
export class CertificationReview {
  @Prop({ ref: "cohorts", required: false, type: Types.ObjectId })
  cohort?: Cohort

  @Prop({ ref: "courses", required: true, type: Types.ObjectId })
  course: Course

  @Prop({ default: mongoose.now(), type: Date })
  createdAt: Date

  @Prop({ required: false, type: Date })
  deletedAt?: Date

  @Prop({ required: false, type: Date })
  issuedAt?: Date

  @Prop({ required: false, type: String })
  certificateNumber?: string

  @Prop({ required: false, type: Object })
  prerequisites?: Record<string, unknown>

  @Prop({ default: mongoose.now(), type: Date })
  requestedAt: Date

  @Prop({ required: false, type: Date })
  reviewedAt?: Date

  @Prop({ ref: "users", required: false, type: Types.ObjectId })
  reviewedBy?: User

  @Prop({ required: false, type: String })
  reviewNote?: string

  @Prop({ ref: "users", required: true, type: Types.ObjectId })
  student: User

  @Prop({ enum: ["ready_for_review", "approved", "rejected"], required: true, type: String })
  status: CertificationReviewStatus

  @Prop({ default: mongoose.now(), type: Date })
  updatedAt: Date
}

export const CertificationReviewSchema = SchemaFactory.createForClass(CertificationReview)
CertificationReviewSchema.index({ course: 1, student: 1 }, { unique: true, partialFilterExpression: { deletedAt: { $exists: false } } })
CertificationReviewSchema.index({ cohort: 1, status: 1 })
CertificationReviewSchema.index({ student: 1, status: 1 })
