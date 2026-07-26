import { Injectable } from "@nestjs/common"
import { EventBus } from "@nestjs/cqrs"
import { InjectModel } from "@nestjs/mongoose"
import { Effect } from "effect"
import { Model, Types } from "mongoose"

import { User as UserDocument } from "../../../database/mongodb/models/user"
import { UserDetailsValidationError } from "../../domain/user/errors/user-details-validation"
import {
  User,
  UserFactoryResult,
  UserProvider,
  UserStatus,
} from "../../domain/user/user"
import { formatPersistence } from "../../utils/format-persistence"
import { DbError, makeDbError } from "../../utils/types"

type UserModelType = Model<UserDocument>

@Injectable()
export class UserRepository {
  constructor(
    @InjectModel(UserDocument.name)
    private readonly userModel: UserModelType,
    private readonly eventBus: EventBus,
  ) {}

  getByEmail(
    email: string,
  ): Effect.Effect<null | User, DbError | UserDetailsValidationError, never> {
    const self = this

    return Effect.gen(function* (_) {
      const existingUser = yield* _(
        Effect.tryPromise({
          catch: makeDbError,
          try: () =>
            self.userModel
              .findOne({
                deletedAt: { $exists: false },
                email,
              })
              .exec(),
        }),
      )

      if (!existingUser) return null

      const user = yield* _(self.toDomain(existingUser))

      return user
    })
  }

  getById(
    userId: string,
  ): Effect.Effect<null | User, DbError | UserDetailsValidationError, never> {
    const self = this

    return Effect.gen(function* (_) {
      const existingUser = yield* _(
        Effect.tryPromise({
          catch: makeDbError,
          try: () =>
            self.userModel
              .findOne({
                _id: userId,
                deletedAt: { $exists: false },
              })
              .exec(),
        }),
      )

      if (!existingUser) return null

      const user = yield* _(self.toDomain(existingUser))

      return user
    })
  }

  save(user: User): Effect.Effect<void, DbError, never> {
    const self = this

    return Effect.gen(function* (_) {
      const data = user.toPrimitives()

      yield* _(
        Effect.tryPromise({
          catch: makeDbError,
          try: () =>
            self.userModel
              .findOneAndUpdate(
                { _id: new Types.ObjectId(data.id) },
                formatPersistence({
                  avatar: data.avatar,
                  createdAt: data.createdAt,
                  deletedAt: data.deletedAt,
                  email: data.email,
                  fullName: data.fullName,
                  provider: data.provider,
                  role: data.role,
                  status: data.status,
                  updatedAt: data.updatedAt,
                  userId: data.id,
                }),
                { new: true, upsert: true },
              )
              .exec(),
        }),
      )

      const events = user.pullDomainEvents()
      events.forEach((event) => self.eventBus.publish(event))
    })
  }

  private toDomain(doc: UserDocument): UserFactoryResult {
    return User.create({
      avatar: doc.avatar,
      createdAt: doc.createdAt,
      deletedAt: doc.deletedAt,
      email: doc.email,
      fullName: doc.fullName,
      id: (doc as any)._id.toString(),
      provider: doc.provider as UserProvider,
      role: doc.role,
      status: doc.status as UserStatus,
      updatedAt: doc.updatedAt,
    })
  }
}
