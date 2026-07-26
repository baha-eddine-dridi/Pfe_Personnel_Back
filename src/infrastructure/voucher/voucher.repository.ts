import { Injectable } from "@nestjs/common"
import { EventBus } from "@nestjs/cqrs"
import { InjectModel } from "@nestjs/mongoose"
import { Effect } from "effect"
import { Model, Types } from "mongoose"

import { Subscription as SubscriptionDocument } from "../../../database/mongodb/models/subscription"
import { Voucher as VoucherDocument } from "../../../database/mongodb/models/voucher"
import { VoucherDetailsValidationError } from "../../domain/voucher/errors/voucher-details-validation"
import { Voucher, VoucherFactoryResult } from "../../domain/voucher/voucher"
import { formatPersistence } from "../../utils/format-persistence"
import { DbError, makeDbError } from "../../utils/types"

type SubscriptionModelType = Model<SubscriptionDocument>
type VoucherModelType = Model<VoucherDocument>

@Injectable()
export class VoucherRepository {
  constructor(
    @InjectModel(VoucherDocument.name)
    private readonly voucherModel: VoucherModelType,
    @InjectModel(SubscriptionDocument.name)
    private readonly subscriptionModel: SubscriptionModelType,
    private readonly eventBus: EventBus,
  ) {}

  deleteById(voucherId: string): Effect.Effect<boolean, DbError, never> {
    const self = this
    return Effect.gen(function* (_) {
      const result = yield* _(
        Effect.tryPromise({
          catch: makeDbError,
          try: () =>
            self.voucherModel
              .deleteOne({ _id: new Types.ObjectId(voucherId) })
              .exec(),
        }),
      )
      return result.deletedCount > 0
    })
  }

  findVoucherByCode(
    code: string,
  ): Effect.Effect<
    null | Voucher,
    DbError | VoucherDetailsValidationError,
    never
  > {
    const self = this
    return Effect.gen(function* (_) {
      const doc = yield* _(
        Effect.tryPromise({
          catch: makeDbError,
          try: () =>
            self.voucherModel
              .findOne({ code: code.toUpperCase() } as any)
              .exec(),
        }),
      )
      if (!doc) return null

      const subDoc = yield* _(
        Effect.tryPromise({
          catch: makeDbError,
          try: () =>
            self.subscriptionModel
              .findOne({ _id: doc.subscription } as any)
              .exec(),
        }),
      )

      return yield* _(self.voucherToDomain(doc, subDoc))
    })
  }

  save(voucher: Voucher): Effect.Effect<void, DbError, never> {
    const self = this
    return Effect.gen(function* (_) {
      const data = voucher.toPrimitives()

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
                  subscriptionType: "voucher",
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
            self.voucherModel
              .findOneAndUpdate(
                { _id: new Types.ObjectId(data.id) },
                formatPersistence({
                  code: data.code,
                  generatedAt: data.generatedAt,
                  redeemedAt: data.redeemedAt,
                  status: data.status,
                  subscription: new Types.ObjectId(data.id),
                  voucherRequest:
                    data.voucherRequestId &&
                    data.voucherRequestId !== "standalone"
                      ? new Types.ObjectId(data.voucherRequestId)
                      : null,
                }),
                { new: true, upsert: true },
              )
              .exec(),
        }),
      )

      const events = voucher.pullDomainEvents()
      events.forEach((event) => self.eventBus.publish(event))
    })
  }

  private voucherToDomain(
    doc: VoucherDocument,
    subDoc: null | SubscriptionDocument,
  ): VoucherFactoryResult {
    return Voucher.create({
      code: doc.code,
      courseId: subDoc ? (subDoc as any).course?.toString() : "",
      generatedAt: doc.generatedAt,
      id: (doc as any)._id.toString(),
      planId: subDoc ? (subDoc as any).plan?.toString() : undefined,
      redeemedAt: doc.redeemedAt,
      status: doc.status as "pending" | "redeemed",
      studentId: subDoc ? subDoc.student.toString() : "",
      voucherRequestId: (doc as any).voucherRequest?.toString() || "standalone",
    })
  }
}
