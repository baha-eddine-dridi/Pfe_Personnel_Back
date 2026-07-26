import { IQueryHandler, QueryHandler } from "@nestjs/cqrs"
import { InjectModel } from "@nestjs/mongoose"
import { Model, PipelineStage, Types } from "mongoose"

import { FollowUpSession as FollowUpSessionDocument } from "../../../../../database/mongodb/models/follow-up-session"
import { ListFollowUpsByCohortQuery } from "./list-follow-ups-by-cohort.query"

@QueryHandler(ListFollowUpsByCohortQuery)
export class ListFollowUpsByCohortHandler implements IQueryHandler<ListFollowUpsByCohortQuery> {
  constructor(
    @InjectModel(FollowUpSessionDocument.name)
    private readonly sessionModel: Model<FollowUpSessionDocument>,
  ) {}

  async execute(query: ListFollowUpsByCohortQuery) {
    // Auto-complete sessions whose endAt has passed
    await this.sessionModel.updateMany(
      {
        cohort: new Types.ObjectId(query.cohortId),
        deletedAt: { $exists: false },
        endAt: { $lte: new Date() },
        status: "scheduled",
      } as any,
      { $set: { status: "completed", updatedAt: new Date() } },
    )

    const pipeline = this.buildPipeline(
      query.cohortId,
      query.limit,
      query.offset,
    )
    return this.sessionModel.aggregate(pipeline)
  }

  private buildPipeline(
    cohortId: string,
    limit?: number,
    offset?: number,
  ): PipelineStage[] {
    const stages: PipelineStage[] = [
      {
        $match: {
          cohort: new Types.ObjectId(cohortId),
          deletedAt: { $exists: false },
        },
      },
      { $sort: { scheduledAt: -1 } },
    ]

    if (offset) stages.push({ $skip: offset })
    if (limit) stages.push({ $limit: limit })

    stages.push({
      $project: {
        _id: 0,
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
    })

    return stages
  }
}
