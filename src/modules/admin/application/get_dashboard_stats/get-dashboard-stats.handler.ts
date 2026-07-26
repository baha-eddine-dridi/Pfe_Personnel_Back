import { IQueryHandler, QueryHandler } from "@nestjs/cqrs"
import { InjectModel } from "@nestjs/mongoose"
import { Model } from "mongoose"

import { BankTransfer as BankTransferDocument } from "../../../../../database/mongodb/models/bank-transfer"
import { Course as CourseDocument } from "../../../../../database/mongodb/models/course"
import { Enrollment as EnrollmentDocument } from "../../../../../database/mongodb/models/enrollment"
import { User as UserDocument } from "../../../../../database/mongodb/models/user"
import { VoucherRequest as VoucherRequestDocument } from "../../../../../database/mongodb/models/voucher-request"
import { GetDashboardStatsQuery } from "./get-dashboard-stats.query"

interface DashboardStatsResult {
  authDistribution: { credentials: number; google: number }
  enrollmentStatus: {
    completed: number
    inProgress: number
    notStarted: number
  }
  requestsStatus: { approved: number; pending: number; rejected: number }
}

@QueryHandler(GetDashboardStatsQuery)
export class GetDashboardStatsHandler implements IQueryHandler<GetDashboardStatsQuery> {
  constructor(
    @InjectModel(UserDocument.name)
    private readonly userModel: Model<UserDocument>,
    @InjectModel(EnrollmentDocument.name)
    private readonly enrollmentModel: Model<EnrollmentDocument>,
    @InjectModel(VoucherRequestDocument.name)
    private readonly voucherRequestModel: Model<VoucherRequestDocument>,
    @InjectModel(BankTransferDocument.name)
    private readonly bankTransferModel: Model<BankTransferDocument>,
    @InjectModel(CourseDocument.name)
    private readonly courseModel: Model<CourseDocument>,
  ) {}

  async execute(_query: GetDashboardStatsQuery): Promise<DashboardStatsResult> {
    const [authDistribution, enrollmentStatus, requestsStatus] =
      await Promise.all([
        this.getAuthDistribution(),
        this.getEnrollmentStatus(),
        this.getRequestsStatus(),
      ])

    return { authDistribution, enrollmentStatus, requestsStatus }
  }

  private async getAuthDistribution() {
    const totalUsers = await this.userModel.countDocuments({ deletedAt: null })
    const googleUsers = await this.userModel.countDocuments({
      deletedAt: null,
      provider: "google",
    })
    return {
      credentials: totalUsers - googleUsers,
      google: googleUsers,
    }
  }

  private async getEnrollmentStatus() {
    const enrollments = await this.enrollmentModel.aggregate([
      { $match: { deletedAt: null } },
      {
        $lookup: {
          as: "cohortData",
          foreignField: "_id",
          from: "cohorts",
          localField: "cohort",
        },
      },
      { $unwind: { path: "$cohortData", preserveNullAndEmptyArrays: true } },
      {
        $lookup: {
          as: "courseData",
          foreignField: "_id",
          from: "courses",
          localField: "cohortData.course",
        },
      },
      { $unwind: { path: "$courseData", preserveNullAndEmptyArrays: true } },
      {
        $project: {
          completedLessonsCount: 1,
          totalLessons: { $ifNull: ["$courseData.lessonsCount", 0] },
        },
      },
    ])

    let notStarted = 0
    let inProgress = 0
    let completed = 0

    for (const enrollment of enrollments) {
      if (enrollment.completedLessonsCount === 0) {
        notStarted++
      } else if (
        enrollment.totalLessons > 0 &&
        enrollment.completedLessonsCount >= enrollment.totalLessons
      ) {
        completed++
      } else {
        inProgress++
      }
    }

    return { completed, inProgress, notStarted }
  }

  private async getRequestsStatus() {
    const [vrStats, btStats] = await Promise.all([
      this.voucherRequestModel.aggregate([
        { $match: { deletedAt: null } },
        { $group: { _id: "$status", count: { $sum: 1 } } },
      ]),
      this.bankTransferModel.aggregate([
        { $match: { deletedAt: null } },
        { $group: { _id: "$status", count: { $sum: 1 } } },
      ]),
    ])

    const counts = { approved: 0, pending: 0, rejected: 0 }

    for (const stat of vrStats) {
      if (stat._id === "pending") counts.pending += stat.count
      else if (stat._id === "approved") counts.approved += stat.count
      else if (stat._id === "rejected") counts.rejected += stat.count
    }

    for (const stat of btStats) {
      if (stat._id === "pending") counts.pending += stat.count
      else if (stat._id === "accepted") counts.approved += stat.count
      else if (stat._id === "rejected") counts.rejected += stat.count
    }

    return counts
  }
}
