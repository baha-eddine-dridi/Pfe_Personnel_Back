import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose"
import mongoose from "mongoose"

@Schema({ _id: true, collection: "invitations", timestamps: true })
export class Invitation {
  @Prop({ default: mongoose.now(), type: Date }) createdAt: Date
  @Prop({ required: true, type: String, unique: true }) email: string
  @Prop({ required: true, type: String }) invitedBy: string
  @Prop({
    enum: ["admin", "instructor", "student"],
    required: true,
    type: String,
  })
  role: string
  @Prop({
    enum: ["pending", "accepted", "expired"],
    required: true,
    type: String,
  })
  status: string
  @Prop({ default: mongoose.now(), type: Date }) updatedAt: Date
}

export const InvitationSchema = SchemaFactory.createForClass(Invitation)
