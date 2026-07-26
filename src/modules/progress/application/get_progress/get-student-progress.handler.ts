import { IQueryHandler, QueryHandler } from "@nestjs/cqrs"
import { InjectModel } from "@nestjs/mongoose"
import { Model, PipelineStage, Types } from "mongoose"

import { LessonProgress as LessonProgressDocument } from "../../../../../database/mongodb/models/lesson-progress"
import { ModuleProgress as ModuleProgressDocument } from "../../../../../database/mongodb/models/module-progress"
import { GetStudentProgressQuery } from "./get-student-progress.query"

@QueryHandler(GetStudentProgressQuery)
export class GetStudentProgressHandler implements IQueryHandler<GetStudentProgressQuery> {
  constructor(
    @InjectModel(LessonProgressDocument.name)
    private readonly lessonProgressModel: Model<LessonProgressDocument>,
    @InjectModel(ModuleProgressDocument.name)
    private readonly moduleProgressModel: Model<ModuleProgressDocument>,
  ) {}

  async execute(query: GetStudentProgressQuery) {
    const [lessons, modules] = await Promise.all([
      this.lessonProgressModel.aggregate(
        this.buildLessonsPipeline(query.studentId),
      ),
      this.moduleProgressModel.aggregate(
        this.buildModulesPipeline(query.studentId),
      ),
    ])
    return { lessons, modules, studentId: query.studentId }
  }

  private buildLessonsPipeline(studentId: string): PipelineStage[] {
    return [
      { $match: { student: new Types.ObjectId(studentId) } },
      {
        $project: {
          _id: 0,
          cohort: { $toString: "$cohort" },
          completedAt: 1,
          completedQuestionsCount: 1,
          course: { $toString: "$course" },
          createdAt: 1,
          lesson: { $toString: "$lesson" },
          lessonProgressId: { $toString: "$_id" },
          score: 1,
          startedAt: 1,
          status: 1,
          updatedAt: 1,
        },
      },
    ]
  }

  private buildModulesPipeline(studentId: string): PipelineStage[] {
    return [
      { $match: { student: new Types.ObjectId(studentId) } },
      {
        $project: {
          _id: 0,
          cohort: { $toString: "$cohort" },
          completedAt: 1,
          completedLessonsCount: 1,
          course: { $toString: "$course" },
          createdAt: 1,
          module: { $toString: "$module" },
          moduleProgressId: { $toString: "$_id" },
          score: 1,
          startedAt: 1,
          status: 1,
          updatedAt: 1,
        },
      },
    ]
  }
}
