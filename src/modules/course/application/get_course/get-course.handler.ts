import { IQueryHandler, QueryHandler } from "@nestjs/cqrs"
import { InjectModel } from "@nestjs/mongoose"
import { Model, PipelineStage, Types } from "mongoose"

import { Course as CourseDocument } from "../../../../../database/mongodb/models/course"
import { GetCourseQuery } from "./get-course.query"

export type GetCourseResponse = {
  categoryId: string
  courseId: string
  coverURL: string
  createdAt: string
  descriptionURL: string
  lessonsCount: number
  modulesCount: number
  price: number
  rate: number
  title: string
  updatedAt: string
}

@QueryHandler(GetCourseQuery)
export class GetCourseHandler implements IQueryHandler<
  GetCourseQuery,
  GetCourseResponse | null
> {
  constructor(
    @InjectModel(CourseDocument.name)
    private readonly courseModel: Model<CourseDocument>,
  ) {}

  async execute(query: GetCourseQuery): Promise<GetCourseResponse | null> {
    const [results] = await this.courseModel.aggregate<GetCourseResponse>(
      this.buildPipeline(query.courseId),
    )
    return results ?? null
  }

  private buildPipeline(courseId: string): PipelineStage[] {
    return [
      {
        $match: {
          _id: new Types.ObjectId(courseId),
          deletedAt: { $exists: false },
          $or: [{ status: "published" }, { status: { $exists: false } }],
        },
      },
      {
        $lookup: {
          as: "category",
          foreignField: "_id",
          from: "categories",
          localField: "category",
        },
      },
      {
        $unwind: {
          path: "$category",
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $project: {
          _id: 0,
          categoryId: { $toString: "$category._id" },
          courseId: { $toString: "$_id" },
          coverURL: 1,
          createdAt: { $toString: "$createdAt" },
          descriptionURL: 1,
          lessonsCount: 1,
          modulesCount: 1,
          price: 1,
          rate: 1,
          status: { $ifNull: ["$status", "published"] },
          title: 1,
          updatedAt: { $toString: "$updatedAt" },
        },
      },
    ]
  }
}
