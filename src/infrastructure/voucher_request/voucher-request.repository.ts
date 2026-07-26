import { Injectable } from "@nestjs/common"
import { EventBus } from "@nestjs/cqrs"
import { InjectModel } from "@nestjs/mongoose"
import { Effect } from "effect"
import { Model, Types } from "mongoose"

import { VoucherRequestDocument } from "../../../database/mongodb/models/voucher-request"
import { VoucherRequestValidationError } from "../../domain/voucher_request/errors/voucher-request-validation"
import {
  VoucherRequest,
  VoucherRequestFactoryResult,
  VoucherRequestStatus,
} from "../../domain/voucher_request/voucher-request"
import { formatPersistence } from "../../utils/format-persistence"
import { DbError, makeDbError } from "../../utils/types"

type FindRequestParams = {
  courseId: string
  planId?: string
  status?: VoucherRequestStatus
  studentId: string
}

@Injectable()
export class VoucherRequestRepository {
  constructor(
    @InjectModel("voucherRequests")
    private readonly voucherRequestModel: Model<VoucherRequestDocument>,
    private readonly eventBus: EventBus,
  ) {}

  findRequest(
    params: FindRequestParams,
  ): Effect.Effect<
    null | VoucherRequest,
    DbError | VoucherRequestValidationError,
    never
  > {
    const self = this
    return Effect.gen(function* (_) {
      const filter: Record<string, unknown> = {
        course: new Types.ObjectId(params.courseId),
        student: new Types.ObjectId(params.studentId),
      }

      if (params.status) filter["status"] = params.status
      if (params.planId && Types.ObjectId.isValid(params.planId)) {
        filter["plan"] = new Types.ObjectId(params.planId)
      }

      const doc = yield* _(
        Effect.tryPromise({
          catch: makeDbError,
          try: () => self.voucherRequestModel.findOne(filter as any).exec(),
        }),
      )
      if (!doc) return null
      return yield* _(self.voucherRequestToDomain(doc))
    })
  }

  findRequestById(
    voucherRequestId: string,
  ): Effect.Effect<
    null | VoucherRequest,
    DbError | VoucherRequestValidationError,
    never
  > {
    const self = this
    return Effect.gen(function* (_) {
      const doc = yield* _(
        Effect.tryPromise({
          catch: makeDbError,
          try: () =>
            self.voucherRequestModel
              .findOne({ _id: new Types.ObjectId(voucherRequestId) })
              .exec(),
        }),
      )
      if (!doc) return null
      return yield* _(self.voucherRequestToDomain(doc))
    })
  }

  save(request: VoucherRequest): Effect.Effect<void, DbError, never> {
    const self = this
    return Effect.gen(function* (_) {
      const data = request.toPrimitives()

      yield* _(
        Effect.tryPromise({
          catch: makeDbError,
          try: () =>
            self.voucherRequestModel
              .findOneAndUpdate(
                { _id: new Types.ObjectId(data.id) },
                formatPersistence({
                  course: new Types.ObjectId(data.courseId),
                  deletedAt: data.deletedAt,
                  handledAt: data.handledAt,
                  plan:
                    data.planId && Types.ObjectId.isValid(data.planId)
                      ? new Types.ObjectId(data.planId)
                      : undefined,
                  requestedAt: data.requestedAt,
                  status: data.status,
                  student: new Types.ObjectId(data.studentId),
                }),
                { new: true, upsert: true },
              )
              .exec(),
        }),
      )

      const events = request.pullDomainEvents()
      events.forEach((event) => self.eventBus.publish(event))
    })
  }

  private voucherRequestToDomain(
    doc: VoucherRequestDocument,
  ): VoucherRequestFactoryResult {
    return VoucherRequest.create({
      courseId: doc.course.toString(),
      deletedAt: doc.deletedAt,
      handledAt: doc.handledAt,
      id: (doc as any)._id.toString(),
      planId: (doc as any).plan?.toString(),
      requestedAt: doc.requestedAt,
      status: doc.status as VoucherRequestStatus,
      studentId: doc.student.toString(),
    })
  }
}
