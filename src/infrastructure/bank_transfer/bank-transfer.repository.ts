import { Injectable } from "@nestjs/common"
import { EventBus } from "@nestjs/cqrs"
import { InjectModel } from "@nestjs/mongoose"
import { Effect } from "effect"
import { Model, Types } from "mongoose"

import { BankTransfer as BankTransferDocument } from "../../../database/mongodb/models/bank-transfer"
import { Subscription as SubscriptionDocument } from "../../../database/mongodb/models/subscription"
import {
  BankTransfer,
  BankTransferFactoryResult,
  BankTransferStatus,
} from "../../domain/bank_transfer/bank-transfer"
import { BankTransferDetailsValidationError } from "../../domain/bank_transfer/errors/bank-transfer-details-validation"
import { formatPersistence } from "../../utils/format-persistence"
import { DbError, makeDbError } from "../../utils/types"

type BankTransferModelType = Model<BankTransferDocument>
type SubscriptionModelType = Model<SubscriptionDocument>

@Injectable()
export class BankTransferRepository {
  constructor(
    @InjectModel(BankTransferDocument.name)
    private readonly bankTransferModel: BankTransferModelType,
    @InjectModel(SubscriptionDocument.name)
    private readonly subscriptionModel: SubscriptionModelType,
    private readonly eventBus: EventBus,
  ) {}

  findById(
    bankTransferId: string,
  ): Effect.Effect<
    BankTransfer | null,
    BankTransferDetailsValidationError | DbError,
    never
  > {
    const self = this
    return Effect.gen(function* (_) {
      const btDoc = yield* _(
        Effect.tryPromise({
          catch: makeDbError,
          try: () =>
            self.bankTransferModel
              .findOne({ _id: new Types.ObjectId(bankTransferId) } as any)
              .exec(),
        }),
      )
      if (!btDoc) return null

      const subDoc = yield* _(
        Effect.tryPromise({
          catch: makeDbError,
          try: () =>
            self.subscriptionModel
              .findOne({ _id: (btDoc as any).subscription } as any)
              .exec(),
        }),
      )
      if (!subDoc) return null

      return yield* _(self.toDomain(btDoc, subDoc))
    })
  }

  findByStudentAndCourse(
    studentId: string,
    courseId: string,
  ): Effect.Effect<
    BankTransfer | null,
    BankTransferDetailsValidationError | DbError,
    never
  > {
    const self = this
    return Effect.gen(function* (_) {
      const subDoc = yield* _(
        Effect.tryPromise({
          catch: makeDbError,
          try: () =>
            self.subscriptionModel
              .findOne({
                course: new Types.ObjectId(courseId),
                student: new Types.ObjectId(studentId),
                subscriptionType: "bankTransfer",
              } as any)
              .exec(),
        }),
      )
      if (!subDoc) return null

      const btDoc = yield* _(
        Effect.tryPromise({
          catch: makeDbError,
          try: () =>
            self.bankTransferModel
              .findOne({ subscription: (subDoc as any)._id } as any)
              .exec(),
        }),
      )
      if (!btDoc) return null

      return yield* _(self.toDomain(btDoc, subDoc))
    })
  }

  findPendingByStudentAndCourse(
    studentId: string,
    courseId: string,
  ): Effect.Effect<
    BankTransfer | null,
    BankTransferDetailsValidationError | DbError,
    never
  > {
    const self = this
    return Effect.gen(function* (_) {
      const subDocs = yield* _(
        Effect.tryPromise({
          catch: makeDbError,
          try: () =>
            self.subscriptionModel
              .find({
                course: new Types.ObjectId(courseId),
                student: new Types.ObjectId(studentId),
                subscriptionType: "bankTransfer",
              } as any)
              .exec(),
        }),
      )
      if (subDocs.length === 0) return null

      const subIds = subDocs.map((s: any) => s._id)
      const btDoc = yield* _(
        Effect.tryPromise({
          catch: makeDbError,
          try: () =>
            self.bankTransferModel
              .findOne({
                status: "pending",
                subscription: { $in: subIds },
              } as any)
              .exec(),
        }),
      )
      if (!btDoc) return null

      const subDoc = subDocs.find((s: any) =>
        s._id.equals((btDoc as any).subscription),
      )
      if (!subDoc) return null

      return yield* _(self.toDomain(btDoc, subDoc))
    })
  }

  save(bankTransfer: BankTransfer): Effect.Effect<void, DbError, never> {
    const self = this
    return Effect.gen(function* (_) {
      const data = bankTransfer.toPrimitives()

      yield* _(
        Effect.tryPromise({
          catch: makeDbError,
          try: () =>
            self.subscriptionModel
              .findOneAndUpdate(
                { _id: new Types.ObjectId(data.id) } as any,
                formatPersistence({
                  course: new Types.ObjectId(data.courseId),
                  plan:
                    data.planId && Types.ObjectId.isValid(data.planId)
                      ? new Types.ObjectId(data.planId)
                      : undefined,
                  student: new Types.ObjectId(data.studentId),
                  subscriptionType: "bankTransfer",
                  updatedAt: new Date(),
                }),
                { new: true, upsert: true },
              )
              .exec(),
        }),
      )

      yield* _(
        Effect.tryPromise({
          catch: makeDbError,
          try: () =>
            self.bankTransferModel
              .findOneAndUpdate(
                { _id: new Types.ObjectId(data.id) } as any,
                formatPersistence({
                  bankTransferDocumentURL: data.bankTransferDocumentURL,
                  createdAt: data.createdAt,
                  deletedAt: data.deletedAt,
                  reviewedAt: data.reviewedAt,
                  status: data.status,
                  submittedAt: data.submittedAt,
                  subscription: new Types.ObjectId(data.id),
                  updatedAt: data.updatedAt,
                }),
                { new: true, upsert: true },
              )
              .exec(),
        }),
      )

      const events = bankTransfer.pullDomainEvents()
      events.forEach((event) => self.eventBus.publish(event))
    })
  }

  private toDomain(
    btDoc: BankTransferDocument,
    subDoc: SubscriptionDocument,
  ): BankTransferFactoryResult {
    return BankTransfer.create({
      bankTransferDocumentURL: btDoc.bankTransferDocumentURL,
      courseId: (subDoc as any).course?.toString(),
      createdAt: (btDoc as any).createdAt,
      deletedAt: (btDoc as any).deletedAt,
      id: (btDoc as any)._id.toString(),
      planId: (subDoc as any).plan?.toString(),
      reviewedAt: btDoc.reviewedAt,
      status: btDoc.status as BankTransferStatus,
      studentId: subDoc.student.toString(),
      submittedAt: btDoc.submittedAt,
      updatedAt: (btDoc as any).updatedAt,
    })
  }
}
