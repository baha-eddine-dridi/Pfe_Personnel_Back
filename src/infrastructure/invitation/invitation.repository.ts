import { Injectable } from "@nestjs/common"
import { EventBus } from "@nestjs/cqrs"
import { InjectModel } from "@nestjs/mongoose"
import { Effect } from "effect"
import { Model } from "mongoose"

import { Invitation as InvitationDocument } from "../../../database/mongodb/models/invitation"
import { Invitation } from "../../domain/invitation/invitation"
import { formatPersistence } from "../../utils/format-persistence"
import { DbError, makeDbError } from "../../utils/types"

type InvitationModelType = Model<InvitationDocument>

@Injectable()
export class InvitationRepository {
  constructor(
    @InjectModel(InvitationDocument.name)
    private readonly invitationModel: InvitationModelType,
    private readonly eventBus: EventBus,
  ) {}

  existsByEmail(email: string): Effect.Effect<boolean, DbError, never> {
    const self = this

    return Effect.tryPromise({
      catch: makeDbError,
      try: async () => {
        const count = await self.invitationModel
          .countDocuments({ email: email.toLowerCase(), status: "pending" })
          .exec()
        return count > 0
      },
    })
  }

  getById(id: string): Effect.Effect<Invitation | null, DbError, never> {
    const self = this

    return Effect.tryPromise({
      catch: makeDbError,
      try: async () => {
        const doc = await self.invitationModel.findById(id).exec()
        if (!doc) return null

        return Invitation.fromPrimitives({
          createdAt: doc.createdAt,
          email: doc.email,
          id: (doc as any)._id.toString(),
          invitedBy: doc.invitedBy,
          role: doc.role,
          status: doc.status as any,
          updatedAt: doc.updatedAt,
        })
      },
    })
  }

  save(invitation: Invitation): Effect.Effect<void, DbError, never> {
    const self = this
    const data = invitation.toPrimitives()

    return Effect.tryPromise({
      catch: makeDbError,
      try: async () => {
        await self.invitationModel
          .findOneAndUpdate(
            { _id: data.id },
            formatPersistence({
              createdAt: data.createdAt,
              email: data.email,
              invitedBy: data.invitedBy,
              role: data.role,
              status: data.status,
              updatedAt: data.updatedAt,
            }),
            { new: true, upsert: true },
          )
          .exec()

        const events = invitation.pullDomainEvents()
        events.forEach((event) => self.eventBus.publish(event))
      },
    })
  }
}
