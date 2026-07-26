import { Injectable } from "@nestjs/common"
import { EventBus } from "@nestjs/cqrs"
import { InjectModel } from "@nestjs/mongoose"
import { Effect } from "effect"
import { Model, Types } from "mongoose"

import { Course as CourseDocument } from "../../../database/mongodb/models/course"
import { Lesson as LessonDocument } from "../../../database/mongodb/models/lesson"
import { Module as CourseModuleDocument } from "../../../database/mongodb/models/module"
import { Course, CourseFactoryResult } from "../../domain/course/course"
import { BadCourseTimestampsOrderError } from "../../domain/course/errors/bad-course-timestamps-order"
import { CourseDetailsValidationError } from "../../domain/course/errors/course-details-validation"
import { CourseModule } from "../../domain/course_module/course-module"
import { CourseModuleDetailsValidationError } from "../../domain/course_module/errors/course-module-details-validation"
import { LessonDetailsValidationError } from "../../domain/lesson/errors/lesson-details-validation"
import { Lesson } from "../../domain/lesson/lesson"
import { formatPersistence } from "../../utils/format-persistence"
import { DbError, makeDbError } from "../../utils/types"

type CourseModelType = Model<CourseDocument>
type CourseModuleModelType = Model<CourseModuleDocument>
type LessonModelType = Model<LessonDocument>

@Injectable()
export class CourseRepository {
  constructor(
    @InjectModel(CourseDocument.name)
    private readonly courseModel: CourseModelType,
    @InjectModel(CourseModuleDocument.name)
    private readonly moduleModel: CourseModuleModelType,
    @InjectModel(LessonDocument.name)
    private readonly lessonModel: LessonModelType,
    private readonly eventBus: EventBus,
  ) {}

  deleteLesson(lessonId: string): Effect.Effect<void, DbError, never> {
    const self = this
    return Effect.gen(function* (_) {
      yield* _(
        Effect.tryPromise({
          catch: makeDbError,
          try: () =>
            self.lessonModel
              .findOneAndUpdate({ _id: new Types.ObjectId(lessonId) } as any, {
                deletedAt: new Date(),
              })
              .exec(),
        }),
      )
    })
  }

  deleteModule(moduleId: string): Effect.Effect<void, DbError, never> {
    const self = this
    return Effect.gen(function* (_) {
      yield* _(
        Effect.tryPromise({
          catch: makeDbError,
          try: () =>
            self.moduleModel
              .findOneAndUpdate({ _id: new Types.ObjectId(moduleId) } as any, {
                deletedAt: new Date(),
              })
              .exec(),
        }),
      )
    })
  }

  deleteLessonsByModuleId(moduleId: string): Effect.Effect<void, DbError, never> {
    const self = this
    return Effect.gen(function* (_) {
      yield* _(
        Effect.tryPromise({
          catch: makeDbError,
          try: () =>
            self.lessonModel
              .updateMany(
                {
                  deletedAt: { $exists: false },
                  module: new Types.ObjectId(moduleId),
                } as any,
                { deletedAt: new Date() },
              )
              .exec(),
        }),
      )
    })
  }

  findAll(): Effect.Effect<
    Course[],
    BadCourseTimestampsOrderError | CourseDetailsValidationError | DbError,
    never
  > {
    const self = this
    return Effect.gen(function* (_) {
      const docs = yield* _(
        Effect.tryPromise({
          catch: makeDbError,
          try: () =>
            self.courseModel
              .find({ deletedAt: { $exists: false } } as any)
              .exec(),
        }),
      )
      return yield* _(Effect.all(docs.map((doc) => self.courseToDomain(doc))))
    })
  }

  findAllLessons(): Effect.Effect<
    Lesson[],
    DbError | LessonDetailsValidationError,
    never
  > {
    const self = this
    return Effect.gen(function* (_) {
      const docs = yield* _(
        Effect.tryPromise({
          catch: makeDbError,
          try: () =>
            self.lessonModel
              .find({ deletedAt: { $exists: false } } as any)
              .exec(),
        }),
      )
      return yield* _(Effect.all(docs.map((doc) => self.lessonToDomain(doc))))
    })
  }

  findAllModules(): Effect.Effect<
    CourseModule[],
    CourseModuleDetailsValidationError | DbError,
    never
  > {
    const self = this
    return Effect.gen(function* (_) {
      const docs = yield* _(
        Effect.tryPromise({
          catch: makeDbError,
          try: () =>
            self.moduleModel
              .find({ deletedAt: { $exists: false } } as any)
              .exec(),
        }),
      )
      return yield* _(Effect.all(docs.map((doc) => self.moduleToDomain(doc))))
    })
  }

  findById(
    courseId: string,
  ): Effect.Effect<
    Course | null,
    BadCourseTimestampsOrderError | CourseDetailsValidationError | DbError,
    never
  > {
    const self = this
    return Effect.gen(function* (_) {
      const doc = yield* _(
        Effect.tryPromise({
          catch: makeDbError,
          try: () =>
            self.courseModel
              .findOne({
                _id: new Types.ObjectId(courseId),
                deletedAt: { $exists: false },
              } as any)
              .exec(),
        }),
      )
      if (!doc) return null
      return yield* _(self.courseToDomain(doc))
    })
  }

  findLessonById(
    lessonId: string,
  ): Effect.Effect<
    Lesson | null,
    DbError | LessonDetailsValidationError,
    never
  > {
    const self = this
    return Effect.gen(function* (_) {
      const doc = yield* _(
        Effect.tryPromise({
          catch: makeDbError,
          try: () =>
            self.lessonModel
              .findOne({
                _id: new Types.ObjectId(lessonId),
                deletedAt: { $exists: false },
              } as any)
              .exec(),
        }),
      )
      if (!doc) return null
      return yield* _(self.lessonToDomain(doc))
    })
  }

  findLessonsByCourseModules(
    moduleIds: string[],
  ): Effect.Effect<Lesson[], DbError | LessonDetailsValidationError, never> {
    const self = this
    return Effect.gen(function* (_) {
      const docs = yield* _(
        Effect.tryPromise({
          catch: makeDbError,
          try: () =>
            self.lessonModel
              .find({
                deletedAt: { $exists: false },
                module: { $in: moduleIds.map((id) => new Types.ObjectId(id)) },
              } as any)
              .exec(),
        }),
      )
      return yield* _(Effect.all(docs.map((doc) => self.lessonToDomain(doc))))
    })
  }

  findLessonsByModuleId(
    moduleId: string,
  ): Effect.Effect<Lesson[], DbError | LessonDetailsValidationError, never> {
    const self = this
    return Effect.gen(function* (_) {
      const docs = yield* _(
        Effect.tryPromise({
          catch: makeDbError,
          try: () =>
            self.lessonModel
              .find({
                deletedAt: { $exists: false },
                module: new Types.ObjectId(moduleId),
              } as any)
              .exec(),
        }),
      )
      return yield* _(Effect.all(docs.map((doc) => self.lessonToDomain(doc))))
    })
  }

  findModuleById(
    moduleId: string,
  ): Effect.Effect<
    CourseModule | null,
    CourseModuleDetailsValidationError | DbError,
    never
  > {
    const self = this
    return Effect.gen(function* (_) {
      const doc = yield* _(
        Effect.tryPromise({
          catch: makeDbError,
          try: () =>
            self.moduleModel
              .findOne({
                _id: new Types.ObjectId(moduleId),
                deletedAt: { $exists: false },
              } as any)
              .exec(),
        }),
      )
      if (!doc) return null
      return yield* _(self.moduleToDomain(doc))
    })
  }

  findModulesByCourseId(
    courseId: string,
  ): Effect.Effect<
    CourseModule[],
    CourseModuleDetailsValidationError | DbError,
    never
  > {
    const self = this
    return Effect.gen(function* (_) {
      const docs = yield* _(
        Effect.tryPromise({
          catch: makeDbError,
          try: () =>
            self.moduleModel
              .find({
                course: new Types.ObjectId(courseId),
                deletedAt: { $exists: false },
              } as any)
              .exec(),
        }),
      )
      return yield* _(Effect.all(docs.map((doc) => self.moduleToDomain(doc))))
    })
  }

  save(course: Course): Effect.Effect<void, DbError, never> {
    const self = this
    return Effect.gen(function* (_) {
      yield* _(
        Effect.tryPromise({
          catch: makeDbError,
          try: () =>
            self.courseModel
              .findOneAndUpdate(
                { _id: new Types.ObjectId(course.id) } as any,
                formatPersistence(self.courseToPersistence(course)),
                { new: true, upsert: true },
              )
              .exec(),
        }),
      )

      const events = course.pullDomainEvents()
      events.forEach((event) => self.eventBus.publish(event))
    })
  }

  saveLesson(lesson: Lesson): Effect.Effect<void, DbError, never> {
    const self = this
    return Effect.gen(function* (_) {
      yield* _(
        Effect.tryPromise({
          catch: makeDbError,
          try: () =>
            self.lessonModel
              .findOneAndUpdate(
                { _id: new Types.ObjectId(lesson.toPrimitives().id) } as any,
                formatPersistence(self.lessonToPersistence(lesson)),
                { new: true, upsert: true },
              )
              .exec(),
        }),
      )
    })
  }

  saveModule(courseModule: CourseModule): Effect.Effect<void, DbError, never> {
    const self = this
    const p = courseModule.toPrimitives()
    return Effect.gen(function* (_) {
      yield* _(
        Effect.tryPromise({
          catch: makeDbError,
          try: () =>
            self.moduleModel
              .findOneAndUpdate(
                { _id: new Types.ObjectId(p.id) } as any,
                formatPersistence({
                  course: new Types.ObjectId(p.courseId),
                  createdAt: p.createdAt,
                  lessonsCount: p.lessonsCount,
                  nextModule: p.nextModuleId
                    ? new Types.ObjectId(p.nextModuleId)
                    : undefined,
                  previousModule: p.previousModuleId
                    ? new Types.ObjectId(p.previousModuleId)
                    : undefined,
                  title: p.title,
                  updatedAt: p.updatedAt,
                }),
                { new: true, upsert: true },
              )
              .exec(),
        }),
      )
    })
  }

  private courseToDomain(doc: CourseDocument): CourseFactoryResult {
    return Course.create({
      categoryId: doc.category?.toString(),
      coverURL: doc.coverURL,
      createdAt: doc.createdAt,
      deletedAt: doc.deletedAt,
      description: doc.descriptionURL,
      enrollmentsCount: doc.enrollmentsCount,
      id: (doc as any)._id.toString(),
      lessonsCount: doc.lessonsCount,
      modulesCount: doc.modulesCount,
      price: doc.price,
      rate: doc.rate,
      status: (doc as any).status ?? "published",
      title: doc.title,
      updatedAt: doc.updatedAt,
    })
  }

  private courseToPersistence(course: Course) {
    const primitives = course.toPrimitives()
    return {
      category: primitives.categoryId
        ? new Types.ObjectId(primitives.categoryId)
        : undefined,
      coverURL: primitives.coverURL,
      createdAt: primitives.createdAt,
      deletedAt: primitives.deletedAt,
      descriptionURL: primitives.description,
      enrollmentsCount: primitives.enrollmentsCount,
      lessonsCount: primitives.lessonsCount,
      modulesCount: primitives.modulesCount,
      price: primitives.price,
      rate: primitives.rate,
      status: primitives.status,
      title: primitives.title,
      updatedAt: primitives.updatedAt,
    }
  }

  private lessonToDomain(
    doc: LessonDocument,
  ): Effect.Effect<Lesson, LessonDetailsValidationError, never> {
    return Lesson.create({
      content: (doc as any).content,
      contentType: (doc as any).contentType,
      contentURL: doc.contentURL,
      createdAt: doc.createdAt,
      id: (doc as any)._id.toString(),
      moduleId: doc.module.toString(),
      nextLessonId: doc.nextLesson?.toString(),
      previousLessonId: doc.previousLesson?.toString(),
      questionsCount: doc.questionsCount,
      quizScore: doc.quizScore,
      title: doc.title,
      updatedAt: doc.updatedAt,
    })
  }

  private lessonToPersistence(l: Lesson) {
    const p = l.toPrimitives()
    return {
      content: p.content,
      contentType: p.contentType,
      contentURL: p.contentURL,
      createdAt: p.createdAt,
      module: new Types.ObjectId(p.moduleId),
      nextLesson: p.nextLessonId
        ? new Types.ObjectId(p.nextLessonId)
        : undefined,
      previousLesson: p.previousLessonId
        ? new Types.ObjectId(p.previousLessonId)
        : undefined,
      questionsCount: p.questionsCount,
      quizScore: p.quizScore,
      title: p.title,
      updatedAt: p.updatedAt,
    }
  }

  private moduleToDomain(
    doc: CourseModuleDocument,
  ): Effect.Effect<CourseModule, CourseModuleDetailsValidationError, never> {
    return CourseModule.create({
      courseId: doc.course.toString(),
      createdAt: doc.createdAt,
      id: (doc as any)._id.toString(),
      lessonsCount: doc.lessonsCount,
      nextModuleId: doc.nextModule?.toString(),
      previousModuleId: doc.previousModule?.toString(),
      title: doc.title,
      updatedAt: doc.updatedAt,
    })
  }

  private moduleToPersistence(m: CourseModule) {
    const p = m.toPrimitives()
    return {
      course: new Types.ObjectId(p.courseId),
      createdAt: p.createdAt,
      lessonsCount: p.lessonsCount,
      nextModule: p.nextModuleId
        ? new Types.ObjectId(p.nextModuleId)
        : undefined,
      previousModule: p.previousModuleId
        ? new Types.ObjectId(p.previousModuleId)
        : undefined,
      title: p.title,
      updatedAt: p.updatedAt,
    }
  }
}
