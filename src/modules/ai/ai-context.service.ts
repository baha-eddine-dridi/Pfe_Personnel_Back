import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common"
import { InjectModel } from "@nestjs/mongoose"
import { Model, Types } from "mongoose"

import { Course as CourseDocument } from "../../../database/mongodb/models/course"
import { Enrollment as EnrollmentDocument } from "../../../database/mongodb/models/enrollment"
import { Lesson as LessonDocument } from "../../../database/mongodb/models/lesson"
import { LessonProgress as LessonProgressDocument } from "../../../database/mongodb/models/lesson-progress"
import { Module as ModuleDocument } from "../../../database/mongodb/models/module"
import { ModuleProgress as ModuleProgressDocument } from "../../../database/mongodb/models/module-progress"
import { Plan as PlanDocument } from "../../../database/mongodb/models/plan"
import { Subscription as SubscriptionDocument } from "../../../database/mongodb/models/subscription"

type ProgressDocument = {
  completedAt?: Date
  completedLessonsCount?: number
  completedQuestionsCount?: number
  score?: number
  startedAt?: Date
  status?: string
}

@Injectable()
export class AiContextService {
  constructor(
    @InjectModel(LessonDocument.name)
    private readonly lessonModel: Model<LessonDocument>,
    @InjectModel(ModuleDocument.name)
    private readonly moduleModel: Model<ModuleDocument>,
    @InjectModel(CourseDocument.name)
    private readonly courseModel: Model<CourseDocument>,
    @InjectModel(SubscriptionDocument.name)
    private readonly subscriptionModel: Model<SubscriptionDocument>,
    @InjectModel(PlanDocument.name)
    private readonly planModel: Model<PlanDocument>,
    @InjectModel(EnrollmentDocument.name)
    private readonly enrollmentModel: Model<EnrollmentDocument>,
    @InjectModel(LessonProgressDocument.name)
    private readonly lessonProgressModel: Model<LessonProgressDocument>,
    @InjectModel(ModuleProgressDocument.name)
    private readonly moduleProgressModel: Model<ModuleProgressDocument>,
  ) {}

  async buildLessonContext(userId: string, lessonId: string) {
    const lesson = await this.lessonModel
      .findById(new Types.ObjectId(lessonId))
      .lean()

    if (!lesson) {
      throw new NotFoundException("Lesson not found")
    }

    const moduleId = this.asObjectId((lesson as any).module)
    const module = await this.moduleModel.findById(moduleId).lean()
    if (!module) {
      throw new NotFoundException("Module not found")
    }

    const courseId = this.asObjectId((module as any).course)
    const course = await this.courseModel.findById(courseId).lean()
    if (!course) {
      throw new NotFoundException("Course not found")
    }

    const subscription = await this.findStudentCourseSubscription(
      userId,
      courseId,
    )
    if (!subscription) {
      throw new ForbiddenException("User does not have access to this lesson")
    }
    const aiPlan = await this.resolveAiPlan((subscription as any).plan)

    const [lessonProgress, moduleProgress] = await Promise.all([
      this.lessonProgressModel
        .findOne({
          lesson: new Types.ObjectId(lessonId),
          student: new Types.ObjectId(userId),
        } as any)
        .lean(),
      this.moduleProgressModel
        .findOne({
          module: moduleId,
          student: new Types.ObjectId(userId),
        } as any)
        .lean(),
    ])
    const moduleLessons = await this.lessonModel
      .find({
        deletedAt: { $exists: false },
        module: moduleId,
      } as any)
      .sort({ _id: 1, createdAt: 1 })
      .lean()

    return {
      aiPlan,
      allowed: true,
      courseId: courseId.toString(),
      courseTitle: (course as any).title,
      lessonContentUrl: (lesson as any).contentURL,
      lessonId,
      lessonTitle: (lesson as any).title,
      moduleId: moduleId.toString(),
      moduleLessons: moduleLessons.map((moduleLesson) => ({
        contentUrl: (moduleLesson as any).contentURL,
        isCurrentLesson: (moduleLesson as any)._id.toString() === lessonId,
        lessonId: (moduleLesson as any)._id.toString(),
        title: (moduleLesson as any).title,
      })),
      moduleTitle: (module as any).title,
      progress: {
        lesson: this.formatLessonProgress(
          lessonProgress as null | ProgressDocument,
        ),
        module: this.formatModuleProgress(
          moduleProgress as null | ProgressDocument,
        ),
      },
      userId,
    }
  }

  private asObjectId(value: unknown): Types.ObjectId {
    if (value instanceof Types.ObjectId) return value
    if (typeof value === "object" && value !== null && "_id" in value) {
      return this.asObjectId((value as { _id: unknown })._id)
    }
    return new Types.ObjectId(String(value))
  }

  private async findStudentCourseSubscription(
    userId: string,
    courseId: Types.ObjectId,
  ) {
    const student = new Types.ObjectId(userId)

    const directPlannedSubscription = await this.subscriptionModel
      .findOne({
        course: courseId,
        deletedAt: { $exists: false },
        plan: { $exists: true, $ne: null },
        student,
      } as any)
      .sort({ _id: -1, createdAt: -1, updatedAt: -1 })
      .lean()

    if (directPlannedSubscription) return directPlannedSubscription

    const enrollment = await this.enrollmentModel
      .findOne({
        deletedAt: { $exists: false },
        student,
      } as any)
      .sort({ _id: -1, createdAt: -1, enrolledAt: -1, updatedAt: -1 })
      .lean()

    if (enrollment && (enrollment as any).subscription) {
      const enrollmentSubscription = await this.subscriptionModel
        .findOne({
          _id: this.asObjectId((enrollment as any).subscription),
          course: courseId,
          deletedAt: { $exists: false },
          student,
        } as any)
        .lean()

      if (enrollmentSubscription) {
        return enrollmentSubscription
      }
    }

    const directSubscription = await this.subscriptionModel
      .findOne({
        course: courseId,
        deletedAt: { $exists: false },
        student,
      } as any)
      .sort({ _id: -1, createdAt: -1, updatedAt: -1 })
      .lean()

    if (directSubscription) return directSubscription

    return null
  }

  private formatLessonProgress(progress: null | ProgressDocument) {
    if (!progress) return null
    return {
      completedAt: progress.completedAt ?? null,
      completedQuestionsCount: progress.completedQuestionsCount ?? 0,
      score: progress.score ?? 0,
      startedAt: progress.startedAt ?? null,
      status: progress.status ?? null,
    }
  }

  private formatModuleProgress(progress: null | ProgressDocument) {
    if (!progress) return null
    return {
      completedAt: progress.completedAt ?? null,
      completedLessonsCount: progress.completedLessonsCount ?? 0,
      score: progress.score ?? 0,
      startedAt: progress.startedAt ?? null,
      status: progress.status ?? null,
    }
  }

  private async resolveAiPlan(planId: unknown) {
    if (!planId) {
      return {
        aiDailyCredits: 50,
        aiMaxOutputTokens: 500,
        aiMonthlyCredits: 1000,
        aiQuestionsPerLesson: 10,
        code: "normal",
        name: "Normal",
      }
    }

    const plan = await this.planModel.findById(this.asObjectId(planId)).lean()

    if (!plan) return null

    return {
      aiDailyCredits: (plan as any).aiDailyCredits,
      aiMaxOutputTokens: (plan as any).aiMaxOutputTokens,
      aiMonthlyCredits: (plan as any).aiMonthlyCredits,
      aiQuestionsPerLesson: (plan as any).aiQuestionsPerLesson,
      code: (plan as any).code,
      name: (plan as any).name,
      planId: (plan as any)._id.toString(),
      price: (plan as any).price,
    }
  }
}
