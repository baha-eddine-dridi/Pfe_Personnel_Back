import { IQueryHandler, QueryHandler } from "@nestjs/cqrs"
import { InjectModel } from "@nestjs/mongoose"
import { Model, PipelineStage, Types } from "mongoose"

import { Course as CourseDocument } from "../../../../../database/mongodb/models/course"
import { ListCoursesQuery } from "./list-courses.query"

export type ListCoursesItem = {
  categoryId: string
  courseId: string
  coverURL: string
  createdAt: string
  descriptionURL: string
  lessonsCount: number
  modulesCount: number
  price: number
  rate: number
  status: "draft" | "published"
  title: string
  updatedAt: string
}

export type ListCoursesMetadata = {
  categoryId?: string
  offset: number
  page: number
  query?: string
  size: number
  sort: -1 | 1
  total: number
  totalPages: number
}

export type ListCoursesResponse = {
  courses: ListCoursesItem[]
  metadata: ListCoursesMetadata
}

type ListCoursesAggregationResult = {
  courses?: ListCoursesItem[]
  total?: Array<{ count: number }>
}

@QueryHandler(ListCoursesQuery)
export class ListCoursesHandler implements IQueryHandler<
  ListCoursesQuery,
  ListCoursesResponse
> {
  constructor(
    @InjectModel(CourseDocument.name)
    private readonly courseModel: Model<CourseDocument>,
  ) {}

  async execute(query: ListCoursesQuery): Promise<ListCoursesResponse> {
    const [result] =
      await this.courseModel.aggregate<ListCoursesAggregationResult>(
        this.buildPipeline(query),
      )

    const total = result?.total?.[0]?.count ?? 0
    const size = query.size

    return {
      courses: result?.courses ?? [],
      metadata: {
        ...(query.categoryId ? { categoryId: query.categoryId } : {}),
        offset: query.offset,
        page: size > 0 ? Math.floor(query.offset / size) + 1 : 1,
        ...(query.query ? { query: query.query } : {}),
        size,
        sort: query.sort,
        total,
        totalPages: size > 0 ? Math.ceil(total / size) : 0,
      },
    }
  }

  private buildPipeline(query: ListCoursesQuery): PipelineStage[] {
    const match: Record<string, unknown> = { deletedAt: { $exists: false } }
    const titleSort = query.sort === -1 ? -1 : 1

    if (!query.includeDrafts) {
      match.$or = [{ status: "published" }, { status: { $exists: false } }]
    }

    if (query.categoryId) {
      match.category = new Types.ObjectId(query.categoryId)
    }

    if (query.query) {
      match.title = { $options: "i", $regex: query.query }
    }

    return [
      { $match: match },
      { $sort: { title: titleSort } },
      {
        $lookup: {
          as: "category",
          foreignField: "_id",
          from: "categories",
          localField: "category",
        },
      },
      { $unwind: { path: "$category", preserveNullAndEmptyArrays: true } },
      {
        $lookup: {
          as: "modules",
          from: "modules",
          let: { courseId: "$_id" },
          pipeline: [
            {
              $match: {
                $expr: { $eq: ["$course", "$$courseId"] },
                deletedAt: { $exists: false },
              },
            },
          ],
        },
      },
      {
        $lookup: {
          as: "lessons",
          from: "lessons",
          let: { moduleIds: "$modules._id" },
          pipeline: [
            { $match: { $expr: { $in: ["$module", "$$moduleIds"] } } },
          ],
        },
      },
      {
        $facet: {
          courses: [
            { $skip: query.offset },
            ...(query.size > 0 ? [{ $limit: query.size }] : []),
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
          ],
          total: [{ $count: "count" }],
        },
      },
    ]
  }
}
