import { IQueryHandler, QueryHandler } from "@nestjs/cqrs"
import { InjectModel } from "@nestjs/mongoose"
import { Model, PipelineStage, Types } from "mongoose"

import { LessonProgress as LessonProgressDocument } from "../../../../../database/mongodb/models/lesson-progress"
import { GetLessonProgressQuery } from "./get-lesson-progress.query"

@QueryHandler(GetLessonProgressQuery)
export class GetLessonProgressHandler implements IQueryHandler<GetLessonProgressQuery> {
  constructor(
    @InjectModel(LessonProgressDocument.name)
    private readonly lessonProgressModel: Model<LessonProgressDocument>,
  ) {}

  async execute(query: GetLessonProgressQuery) {
    const results = await this.lessonProgressModel.aggregate(
      this.buildPipeline(query.studentId, query.lessonId),
    )
    return results[0] ?? null
  }

  private buildPipeline(studentId: string, lessonId: string): PipelineStage[] {
    return [
      {
        $match: {
          lesson: new Types.ObjectId(lessonId),
          student: new Types.ObjectId(studentId),
        },
      },
      {
        $project: {
          _id: 0,
          cohort: 1,
          completedAt: 1,
          completedQuestionsCount: 1,
          course: 1,
          createdAt: 1,
          lesson: 1,
          lessonProgressId: { $toString: "$_id" },
          score: 1,
          startedAt: 1,
          status: 1,
          student: 1,
          updatedAt: 1,
        },
      },
    ]
  }
}
