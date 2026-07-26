import { Injectable } from "@nestjs/common"
import { EventBus } from "@nestjs/cqrs"
import { InjectModel } from "@nestjs/mongoose"
import { Effect } from "effect"
import { Model, Types } from "mongoose"

import { Lesson as LessonDocument } from "../../../database/mongodb/models/lesson"
import { LessonProgress as LessonProgressDocument } from "../../../database/mongodb/models/lesson-progress"
import { ModuleProgress as ModuleProgressDocument } from "../../../database/mongodb/models/module-progress"
import { LessonProgressDetailsValidationError } from "../../domain/lesson_progress/errors/lesson-progress-details-validation"
import {
  LessonProgress,
  LessonProgressFactoryResult,
  LessonProgressStatus,
} from "../../domain/lesson_progress/lesson-progress"
import { ModuleProgressDetailsValidationError } from "../../domain/module_progress/errors/module-progress-details-validation"
import {
  ModuleProgress,
  ModuleProgressFactoryResult,
} from "../../domain/module_progress/module-progress"
import { formatPersistence } from "../../utils/format-persistence"
import { DbError, makeDbError } from "../../utils/types"

type LessonModelType = Model<LessonDocument>
type LessonProgressModelType = Model<LessonProgressDocument>
type ModuleProgressModelType = Model<ModuleProgressDocument>

@Injectable()
export class ProgressRepository {
  constructor(
    @InjectModel(LessonProgressDocument.name)
    private readonly lessonProgressModel: LessonProgressModelType,
    @InjectModel(ModuleProgressDocument.name)
    private readonly moduleProgressModel: ModuleProgressModelType,
    @InjectModel(LessonDocument.name)
    private readonly lessonModel: LessonModelType,
    private readonly eventBus: EventBus,
  ) {}

  findLessonProgress(
    studentId: string,
    lessonId: string,
  ): Effect.Effect<
    LessonProgress | null,
    DbError | LessonProgressDetailsValidationError,
    never
  > {
    const self = this
    return Effect.gen(function* (_) {
      const doc = yield* _(
        Effect.tryPromise({
          catch: makeDbError,
          try: () =>
            self.lessonProgressModel
              .findOne({
                lesson: new Types.ObjectId(lessonId),
                student: new Types.ObjectId(studentId),
              } as any)
              .exec(),
        }),
      )
      if (!doc) return null
      return yield* _(self.lessonProgressToDomain(doc))
    })
  }

  findLessonProgressByModule(
    studentId: string,
    lessonIds: string[],
  ): Effect.Effect<
    LessonProgress[],
    DbError | LessonProgressDetailsValidationError,
    never
  > {
    const self = this
    return Effect.gen(function* (_) {
      const docs = yield* _(
        Effect.tryPromise({
          catch: makeDbError,
          try: () =>
            self.lessonProgressModel
              .find({
                lesson: { $in: lessonIds.map((id) => new Types.ObjectId(id)) },
                student: new Types.ObjectId(studentId),
              } as any)
              .exec(),
        }),
      )
      return yield* _(
        Effect.all(docs.map((doc) => self.lessonProgressToDomain(doc))),
      )
    })
  }

  findModuleProgress(
    studentId: string,
    moduleId: string,
  ): Effect.Effect<
    ModuleProgress | null,
    DbError | ModuleProgressDetailsValidationError,
    never
  > {
    const self = this
    return Effect.gen(function* (_) {
      const doc = yield* _(
        Effect.tryPromise({
          catch: makeDbError,
          try: () =>
            self.moduleProgressModel
              .findOne({
                module: new Types.ObjectId(moduleId),
                student: new Types.ObjectId(studentId),
              } as any)
              .exec(),
        }),
      )
      if (!doc) return null
      return yield* _(self.moduleProgressToDomain(doc))
    })
  }

  getLessonDetails(lessonId: string): Effect.Effect<
    {
      moduleId: string
      previousLesson: null | string
      questionsCount: number
    } | null,
    DbError,
    never
  > {
    const self = this
    return Effect.gen(function* (_) {
      const doc = yield* _(
        Effect.tryPromise({
          catch: makeDbError,
          try: () =>
            self.lessonModel
              .findOne({ _id: new Types.ObjectId(lessonId) } as any)
              .select("questionsCount module previousLesson")
              .lean()
              .exec(),
        }),
      )
      if (!doc) return null
      return {
        moduleId: (doc as any).module?.toString() ?? "",
        previousLesson: (doc as any).previousLesson?.toString() ?? null,
        questionsCount: (doc as any).questionsCount ?? 0,
      }
    })
  }

  getModuleLessonsCount(
    moduleId: string,
  ): Effect.Effect<number, DbError, never> {
    const self = this
    return Effect.gen(function* (_) {
      const count = yield* _(
        Effect.tryPromise({
          catch: makeDbError,
          try: () =>
            self.lessonModel
              .countDocuments({ module: new Types.ObjectId(moduleId) } as any)
              .exec(),
        }),
      )
      return count
    })
  }

  lessonExists(lessonId: string): Effect.Effect<boolean, DbError, never> {
    const self = this
    return Effect.gen(function* (_) {
      const doc = yield* _(
        Effect.tryPromise({
          catch: makeDbError,
          try: () =>
            self.lessonModel
              .exists({ _id: new Types.ObjectId(lessonId) } as any)
              .exec(),
        }),
      )
      return doc !== null
    })
  }

  save(progress: LessonProgress): Effect.Effect<void, DbError, never> {
    const self = this
    return Effect.gen(function* (_) {
      yield* _(
        Effect.tryPromise({
          catch: makeDbError,
          try: () =>
            self.lessonProgressModel
              .findOneAndUpdate(
                { _id: new Types.ObjectId(progress.id) } as any,
                formatPersistence(self.lessonProgressToPersistence(progress)),
                { new: true, upsert: true },
              )
              .exec(),
        }),
      )

      const events = progress.pullDomainEvents()
      events.forEach((event) => self.eventBus.publish(event))
    })
  }

  saveModuleProgress(
    progress: ModuleProgress,
  ): Effect.Effect<void, DbError, never> {
    const self = this
    return Effect.gen(function* (_) {
      yield* _(
        Effect.tryPromise({
          catch: makeDbError,
          try: () =>
            self.moduleProgressModel
              .findOneAndUpdate(
                { _id: new Types.ObjectId(progress.id) } as any,
                formatPersistence(self.moduleProgressToPersistence(progress)),
                { new: true, upsert: true },
              )
              .exec(),
        }),
      )

      const events = progress.pullDomainEvents()
      events.forEach((event) => self.eventBus.publish(event))
    })
  }

  private lessonProgressToDomain(
    doc: LessonProgressDocument,
  ): LessonProgressFactoryResult {
    return LessonProgress.create({
      cohortId: doc.cohort.toString(),
      completedAt: doc.completedAt,
      completedQuestionsCount: doc.completedQuestionsCount,
      courseId: doc.course.toString(),
      createdAt: doc.createdAt,
      id: (doc as any)._id.toString(),
      lessonId: doc.lesson.toString(),
      score: doc.score,
      startedAt: doc.startedAt,
      status: doc.status as LessonProgressStatus,
      studentId: doc.student.toString(),
      updatedAt: doc.updatedAt,
    })
  }

  private lessonProgressToPersistence(progress: LessonProgress) {
    const primitives = progress.toPrimitives()
    return {
      cohort: new Types.ObjectId(primitives.cohortId),
      completedAt: primitives.completedAt,
      completedQuestionsCount: primitives.completedQuestionsCount,
      course: new Types.ObjectId(primitives.courseId),
      createdAt: primitives.createdAt,
      lesson: new Types.ObjectId(primitives.lessonId),
      score: primitives.score,
      startedAt: primitives.startedAt,
      status: primitives.status,
      student: new Types.ObjectId(primitives.studentId),
      updatedAt: primitives.updatedAt,
    }
  }

  private moduleProgressToDomain(
    doc: ModuleProgressDocument,
  ): ModuleProgressFactoryResult {
    return ModuleProgress.create({
      cohortId: doc.cohort.toString(),
      completedAt: doc.completedAt,
      completedLessonsCount: doc.completedLessonsCount,
      courseId: doc.course.toString(),
      createdAt: doc.createdAt,
      id: (doc as any)._id.toString(),
      lessonProgressPointer: doc.lessonProgressPointer?.toString(),
      moduleId: doc.module.toString(),
      score: doc.score,
      startedAt: doc.startedAt,
      status: doc.status as "completed" | "started",
      studentId: doc.student.toString(),
      updatedAt: doc.updatedAt,
    })
  }

  private moduleProgressToPersistence(progress: ModuleProgress) {
    const primitives = progress.toPrimitives()
    return {
      cohort: new Types.ObjectId(primitives.cohortId),
      completedAt: primitives.completedAt,
      completedLessonsCount: primitives.completedLessonsCount,
      course: new Types.ObjectId(primitives.courseId),
      createdAt: primitives.createdAt,
      lessonProgressPointer: primitives.lessonProgressPointer
        ? new Types.ObjectId(primitives.lessonProgressPointer)
        : undefined,
      module: new Types.ObjectId(primitives.moduleId),
      score: primitives.score,
      startedAt: primitives.startedAt,
      status: primitives.status,
      student: new Types.ObjectId(primitives.studentId),
      updatedAt: primitives.updatedAt,
    }
  }
}
