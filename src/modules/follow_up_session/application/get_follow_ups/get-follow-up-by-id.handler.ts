import { IQueryHandler, QueryHandler } from "@nestjs/cqrs"
import { InjectModel } from "@nestjs/mongoose"
import { Model, PipelineStage, Types } from "mongoose"

import { FollowUpSession as FollowUpSessionDocument } from "../../../../../database/mongodb/models/follow-up-session"
import { GetFollowUpByIdQuery } from "./get-follow-up-by-id.query"

@QueryHandler(GetFollowUpByIdQuery)
export class GetFollowUpByIdHandler implements IQueryHandler<GetFollowUpByIdQuery> {
  constructor(
    @InjectModel(FollowUpSessionDocument.name)
    private readonly sessionModel: Model<FollowUpSessionDocument>,
  ) {}

  async execute(query: GetFollowUpByIdQuery) {
    const results = await this.sessionModel.aggregate(
      this.buildPipeline(query.sessionId),
    )
    return results[0] ?? null
  }

  private buildPipeline(sessionId: string): PipelineStage[] {
    return [
      {
        $match: {
          _id: new Types.ObjectId(sessionId),
          deletedAt: { $exists: false },
        },
      },
      {
        $lookup: {
          as: "attendanceRecords",
          from: "attendance_records",
          let: { sessionId: "$_id" },
          pipeline: [
            {
              $match: {
                $expr: { $eq: ["$followUpSession", "$$sessionId"] },
              },
            },
            {
              $lookup: {
                as: "studentInfo",
                from: "users",
                let: { studentId: "$student" },
                pipeline: [
                  { $match: { $expr: { $eq: ["$_id", "$$studentId"] } } },
                  { $project: { _id: 1, email: 1, fullName: 1 } },
                ],
              },
            },
            { $set: { studentInfo: { $arrayElemAt: ["$studentInfo", 0] } } },
            {
              $project: {
                _id: 0,
                markedAt: 1,
                recordId: { $toString: "$_id" },
                status: 1,
                studentId: { $toString: "$student" },
                studentName: "$studentInfo.fullName",
              },
            },
          ],
        },
      },
      {
        $project: {
          _id: 0,
          attendanceRecords: 1,
          cohortId: { $toString: "$cohort" },
          createdAt: 1,
          endAt: 1,
          meetingLink: 1,
          modulePrerequisiteId: {
            $cond: {
              else: null,
              if: { $ifNull: ["$modulePrerequisite", false] },
              then: { $toString: "$modulePrerequisite" },
            },
          },
          replayAvailable: 1,
          replayUrl: 1,
          scheduledAt: 1,
          sessionId: { $toString: "$_id" },
          status: 1,
          title: 1,
          updatedAt: 1,
        },
      },
    ]
  }
}
