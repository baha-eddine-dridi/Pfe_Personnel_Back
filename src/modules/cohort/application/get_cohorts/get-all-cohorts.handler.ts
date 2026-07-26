import { IQueryHandler, QueryHandler } from "@nestjs/cqrs"
import { InjectModel } from "@nestjs/mongoose"
import { Model, PipelineStage } from "mongoose"

import { Cohort as CohortDocument } from "../../../../../database/mongodb/models/cohort"
import { GetAllCohortsQuery } from "./get-all-cohorts.query"

@QueryHandler(GetAllCohortsQuery)
export class GetAllCohortsHandler implements IQueryHandler<GetAllCohortsQuery> {
  constructor(
    @InjectModel(CohortDocument.name)
    private readonly cohortModel: Model<CohortDocument>,
  ) {}

  async execute(_query: GetAllCohortsQuery) {
    return this.cohortModel.aggregate(this.buildPipeline())
  }

  private buildPipeline(): PipelineStage[] {
    return [
      { $match: { deletedAt: { $exists: false } } },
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
          enrollmentCount: { $size: "$enrollments" },
          name: 1,
          startDate: 1,
          status: 1,
          updatedAt: 1,
        },
      },
    ]
  }
}
