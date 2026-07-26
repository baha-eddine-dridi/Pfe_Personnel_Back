import { IQueryHandler, QueryHandler } from "@nestjs/cqrs"
import { InjectModel } from "@nestjs/mongoose"
import { Model, PipelineStage, Types } from "mongoose"

import { WaitList as WaitlistDocument } from "../../../../../database/mongodb/models/waitlist"
import { GetWaitlistQuery } from "./get-waitlist.query"

@QueryHandler(GetWaitlistQuery)
export class GetWaitlistHandler implements IQueryHandler<GetWaitlistQuery> {
  constructor(
    @InjectModel(WaitlistDocument.name)
    private readonly waitlistModel: Model<WaitlistDocument>,
  ) {}

  async execute(query: GetWaitlistQuery) {
    return this.waitlistModel.aggregate(
      this.buildPipeline(query.courseId, query.studentId),
    )
  }

  private buildPipeline(
    courseId?: string,
    studentId?: string,
  ): PipelineStage[] {
    const matchFilter: Record<string, any> = {
      deletedAt: { $exists: false },
      status: "pending",
    }
    if (courseId) matchFilter.course = new Types.ObjectId(courseId)
    if (studentId) matchFilter.student = new Types.ObjectId(studentId)

    return [
      { $match: matchFilter },
      { $sort: { createdAt: 1 } },
      {
        $lookup: {
          as: "student",
          from: "users",
          let: { studentId: "$student" },
          pipeline: [
            {
              $match: {
                $expr: { $eq: ["$_id", "$$studentId"] },
                deletedAt: { $exists: false },
              },
            },
            { $project: { _id: 1, avatar: 1, email: 1, fullName: 1 } },
          ],
        },
      },
      {
        $set: {
          student: { $arrayElemAt: ["$student", 0] },
        },
      },
      {
        $lookup: {
          as: "course",
          from: "courses",
          let: { courseId: "$course" },
          pipeline: [
            {
              $match: {
                $expr: { $eq: ["$_id", "$$courseId"] },
                deletedAt: { $exists: false },
              },
            },
            { $project: { _id: 1, coverURL: 1, title: 1 } },
          ],
        },
      },
      {
        $set: {
          course: { $arrayElemAt: ["$course", 0] },
        },
      },
      {
        $project: {
          _id: 0,
          cohort: 1,
          course: {
            _id: { $toString: "$course._id" },
            coverURL: "$course.coverURL",
            title: "$course.title",
          },
          createdAt: 1,
          handledAt: 1,
          status: 1,
          student: 1,
          updatedAt: 1,
          waitlistId: { $toString: "$_id" },
        },
      },
    ]
  }
}
