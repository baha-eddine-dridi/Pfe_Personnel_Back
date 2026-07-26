import { IQueryHandler, QueryHandler } from "@nestjs/cqrs"
import { InjectModel } from "@nestjs/mongoose"
import { Model, Types } from "mongoose"

import { BankTransfer as BankTransferDocument } from "../../../../../database/mongodb/models/bank-transfer"
import { Cohort as CohortDocument } from "../../../../../database/mongodb/models/cohort"
import { Enrollment as EnrollmentDocument } from "../../../../../database/mongodb/models/enrollment"
import { VoucherRequest as VoucherRequestDocument } from "../../../../../database/mongodb/models/voucher-request"
import { WaitList as WaitlistDocument } from "../../../../../database/mongodb/models/waitlist"
import { CheckSubscriptionEligibilityQuery } from "./check-subscription-eligibility.query"

export type EligibilityResult = {
  cohortId?: string
  courseId: string
  eligible: boolean
  reason?:
    | "already_enrolled"
    | "payment_pending"
    | "voucher_approved"
    | "voucher_request_pending"
    | "waitlisted"
  studentId: string
}

@QueryHandler(CheckSubscriptionEligibilityQuery)
export class CheckSubscriptionEligibilityHandler implements IQueryHandler<CheckSubscriptionEligibilityQuery> {
  constructor(
    @InjectModel(CohortDocument.name)
    private readonly cohortModel: Model<CohortDocument>,
    @InjectModel(EnrollmentDocument.name)
    private readonly enrollmentModel: Model<EnrollmentDocument>,
    @InjectModel(BankTransferDocument.name)
    private readonly bankTransferModel: Model<BankTransferDocument>,
    @InjectModel(VoucherRequestDocument.name)
    private readonly voucherRequestModel: Model<VoucherRequestDocument>,
    @InjectModel(WaitlistDocument.name)
    private readonly waitlistModel: Model<WaitlistDocument>,
  ) {}

  async execute(
    query: CheckSubscriptionEligibilityQuery,
  ): Promise<EligibilityResult> {
    const { courseId, studentId } = query

    // 1. Check if student is enrolled in ANY cohort of this course (active, incoming, or completed)
    const activeCohortsWithEnrollment = await this.cohortModel.aggregate([
      {
        $match: {
          course: new Types.ObjectId(courseId),
          deletedAt: { $exists: false },
        },
      },
      {
        $lookup: {
          as: "enrollments",
          from: "enrollments",
          let: { cohortId: "$_id" },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ["$cohort", "$$cohortId"] },
                    { $eq: ["$student", new Types.ObjectId(studentId)] },
                  ],
                },
                deletedAt: { $exists: false },
              },
            },
          ],
        },
      },
      { $match: { "enrollments.0": { $exists: true } } },
      { $limit: 1 },
    ])

    if (activeCohortsWithEnrollment.length > 0) {
      return {
        cohortId: activeCohortsWithEnrollment[0]._id.toString(),
        courseId,
        eligible: false,
        reason: "already_enrolled",
        studentId,
      }
    }

    // 2. Check if there is already a pending bank transfer for this student+course
    const pendingBankTransfer = await this.bankTransferModel.aggregate([
      {
        $lookup: {
          as: "sub",
          foreignField: "_id",
          from: "subscriptions",
          localField: "subscription",
        },
      },
      { $unwind: "$sub" },
      {
        $match: {
          deletedAt: { $exists: false },
          status: "pending",
          "sub.course": new Types.ObjectId(courseId),
          "sub.student": new Types.ObjectId(studentId),
        },
      },
      { $limit: 1 },
    ])

    if (pendingBankTransfer.length > 0) {
      return {
        courseId,
        eligible: false,
        reason: "payment_pending",
        studentId,
      }
    }

    // 3. Check if student is on the waitlist for this course
    const waitlistEntry = await this.waitlistModel
      .findOne({
        course: new Types.ObjectId(courseId),
        status: "pending",
        student: new Types.ObjectId(studentId),
      } as any)
      .exec()

    if (waitlistEntry) {
      return {
        courseId,
        eligible: false,
        reason: "waitlisted",
        studentId,
      }
    }

    // 4. Check if there is already a pending or approved voucher request for this student+course
    const activeVoucherRequest = await this.voucherRequestModel
      .findOne({
        course: new Types.ObjectId(courseId),
        deletedAt: { $exists: false },
        status: { $in: ["pending", "approved"] },
        student: new Types.ObjectId(studentId),
      } as any)
      .exec()

    if (activeVoucherRequest) {
      const vrStatus = (activeVoucherRequest as any).status
      return {
        courseId,
        eligible: false,
        reason:
          vrStatus === "approved"
            ? "voucher_approved"
            : "voucher_request_pending",
        studentId,
      }
    }

    // 5. Student is eligible to start the payment flow
    return {
      courseId,
      eligible: true,
      studentId,
    }
  }
}
