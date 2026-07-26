import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common"
import { InjectModel } from "@nestjs/mongoose"
import { Category as CategoryDocument } from "database/mongodb/models/category"
import { Course as CourseDocument } from "database/mongodb/models/course"
import { Model, Types } from "mongoose"

@Injectable()
export class CategoryManagementService {
  constructor(
    @InjectModel(CategoryDocument.name)
    private readonly categoryModel: Model<CategoryDocument>,
    @InjectModel(CourseDocument.name)
    private readonly courseModel: Model<CourseDocument>,
  ) {}

  async create(title: string) {
    const cleanTitle = this.cleanTitle(title)
    const existing = await this.categoryModel.findOne({ title: cleanTitle })

    if (existing) {
      throw new ConflictException("category already exists")
    }

    const category = await this.categoryModel.create({
      _id: new Types.ObjectId(),
      title: cleanTitle,
      totalCourses: 0,
    })

    return this.toDto(category)
  }

  async delete(categoryId: string) {
    if (!Types.ObjectId.isValid(categoryId)) {
      throw new BadRequestException("invalid category id")
    }

    const usedByCourses = await this.courseModel.countDocuments({
      category: new Types.ObjectId(categoryId),
      deletedAt: { $exists: false },
    } as any)

    if (usedByCourses > 0) {
      throw new ConflictException("category is used by courses")
    }

    const result = await this.categoryModel.deleteOne({
      _id: new Types.ObjectId(categoryId),
    })

    if (result.deletedCount === 0) {
      throw new NotFoundException("category not found")
    }

    return { ok: true }
  }

  async update(categoryId: string, title: string) {
    if (!Types.ObjectId.isValid(categoryId)) {
      throw new BadRequestException("invalid category id")
    }

    const cleanTitle = this.cleanTitle(title)
    const existing = await this.categoryModel.findOne({
      _id: { $ne: new Types.ObjectId(categoryId) },
      title: cleanTitle,
    })

    if (existing) {
      throw new ConflictException("category already exists")
    }

    const category = await this.categoryModel.findOneAndUpdate(
      { _id: new Types.ObjectId(categoryId) },
      { title: cleanTitle },
      { new: true },
    )

    if (!category) {
      throw new NotFoundException("category not found")
    }

    return this.toDto(category)
  }

  private cleanTitle(title: string) {
    const cleanTitle = title?.trim()

    if (!cleanTitle) {
      throw new BadRequestException("title is required")
    }

    return cleanTitle
  }

  private toDto(category: CategoryDocument) {
    return {
      categoryId: category._id.toString(),
      title: category.title,
      totalCourses: category.totalCourses,
    }
  }
}
