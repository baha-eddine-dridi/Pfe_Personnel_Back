import { IQueryHandler, QueryHandler } from "@nestjs/cqrs"
import { InjectModel } from "@nestjs/mongoose"
import { Model, PipelineStage, Types } from "mongoose"

import { Cohort as CohortDocument } from "../../../../../database/mongodb/models/cohort"
import { GetCohortByIdQuery } from "./get-cohort-by-id.query"

@QueryHandler(GetCohortByIdQuery)
export class GetCohortByIdHandler implements IQueryHandler<GetCohortByIdQuery> {
  constructor(
    @InjectModel(CohortDocument.name)
    private readonly cohortModel: Model<CohortDocument>,
  ) {}

  async execute(query: GetCohortByIdQuery) {
    const results = await this.cohortModel.aggregate(
      this.buildPipeline(query.cohortId),
    )
    return results[0] ?? null
  }

  private buildPipeline(cohortId: string): PipelineStage[] {
    return [
      {
        $match: {
          _id: new Types.ObjectId(cohortId),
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
                $expr: { $eq: ["$cohort", "$$cohortId"] },
                deletedAt: { $exists: false },
              },
            },
            {
              $project: {
                _id: 1,
                completedLessonsCount: 1,
                enrolledAt: 1,
                score: 1,
                student: 1,
              },
            },
          ],
        },
      },
      {
        $project: {
          _id: 0,
          cohortId: { $toString: "$_id" },
          course: 1,
          createdAt: 1,
          endDate: 1,
          enrollments: 1,
          name: 1,
          startDate: 1,
          status: 1,
          updatedAt: 1,
        },
      },
    ]
  }
}
