import { Effect, ParseResult, Schema } from "effect"

import { AggregateRoot } from "../../shared/domain/aggregate-root"
import { BadCourseTimestampsOrderError } from "./errors/bad-course-timestamps-order"
import { CourseDetailsValidationError } from "./errors/course-details-validation"
import {
  CourseCreatedEvent,
  CourseDeletedEvent,
  CourseUpdatedEvent,
  LessonAddedEvent,
  LessonReorderedEvent,
  ModuleAddedEvent,
  ModuleReorderedEvent,
} from "./events/course.events"

export type CourseCreateInput = {
  categoryId?: string
  coverURL?: string
  createdAt?: Date
  deletedAt?: Date
  description: string
  enrollmentsCount?: number
  id: string
  lessonsCount?: number
  modulesCount?: number
  price?: number
  rate?: number
  status?: "draft" | "published"
  title: string
  updatedAt?: Date
}

export type CourseFactoryResult = Effect.Effect<
  Course,
  BadCourseTimestampsOrderError | CourseDetailsValidationError,
  never
>

export type CourseProps = {
  categoryId?: string
  coverURL: string
  createdAt: Date
  deletedAt?: Date
  description: string
  enrollmentsCount: number
  id: string
  lessonsCount: number
  modulesCount: number
  price: number
  rate: number
  status: "draft" | "published"
  title: string
  updatedAt: Date
}

const CourseCreateSchema = Schema.Struct({
  categoryId: Schema.optional(Schema.NonEmptyString),
  coverURL: Schema.optional(Schema.String),
  createdAt: Schema.optional(Schema.DateFromSelf),
  deletedAt: Schema.optional(Schema.DateFromSelf),
  description: Schema.NonEmptyString,
  enrollmentsCount: Schema.optional(
    Schema.Number.pipe(Schema.greaterThanOrEqualTo(0)),
  ),
  id: Schema.NonEmptyString,
  lessonsCount: Schema.optional(
    Schema.Number.pipe(Schema.greaterThanOrEqualTo(0)),
  ),
  modulesCount: Schema.optional(
    Schema.Number.pipe(Schema.greaterThanOrEqualTo(0)),
  ),
  price: Schema.optional(Schema.Number.pipe(Schema.greaterThanOrEqualTo(0))),
  rate: Schema.optional(
    Schema.Number.pipe(
      Schema.greaterThanOrEqualTo(0),
      Schema.lessThanOrEqualTo(5),
    ),
  ),
  status: Schema.optional(Schema.Literal("draft", "published")),
  title: Schema.NonEmptyString,
  updatedAt: Schema.optional(Schema.DateFromSelf),
})

export class Course extends AggregateRoot {
  private constructor(private readonly props: CourseProps) {
    super(props.id)
  }

  static create(input: CourseCreateInput): CourseFactoryResult {
    const decode = Schema.decode(CourseCreateSchema, { errors: "all" })

    return Effect.flatMap(
      Effect.mapError(
        decode(input),
        (parseError) =>
          new CourseDetailsValidationError({
            failures: Object.fromEntries(
              ParseResult.ArrayFormatter.formatErrorSync(parseError).map(
                (issue) => [issue.path.join("."), issue.message],
              ),
            ),
          }),
      ),
      (validated) => {
        const now = new Date()
        const createdAt = validated.createdAt ?? now
        const updatedAt = validated.updatedAt ?? now
        const deletedAt = validated.deletedAt

        if (!(createdAt <= updatedAt)) {
          return Effect.fail(new BadCourseTimestampsOrderError())
        }

        if (deletedAt && !(updatedAt <= deletedAt)) {
          return Effect.fail(new BadCourseTimestampsOrderError())
        }

        return Effect.succeed(
          new Course({
            categoryId: validated.categoryId?.trim(),
            coverURL: validated.coverURL ?? "",
            createdAt,
            deletedAt,
            description: validated.description.trim(),
            enrollmentsCount: validated.enrollmentsCount ?? 0,
            id: validated.id.trim(),
            lessonsCount: validated.lessonsCount ?? 0,
            modulesCount: validated.modulesCount ?? 0,
            price: validated.price ?? 0,
            rate: validated.rate ?? 0,
            status: validated.status ?? "published",
            title: validated.title.trim(),
            updatedAt,
          }),
        )
      },
    )
  }

  addLesson(lessonId: string, moduleId: string): Course {
    const updated = new Course({
      ...this.props,
      lessonsCount: this.props.lessonsCount + 1,
      updatedAt: new Date(),
    })
    updated.collectEvent(new LessonAddedEvent(this.id, lessonId, moduleId))
    return updated
  }

  addModule(moduleId: string): Course {
    const updated = new Course({
      ...this.props,
      modulesCount: this.props.modulesCount + 1,
      updatedAt: new Date(),
    })
    updated.collectEvent(new ModuleAddedEvent(this.id, moduleId))
    return updated
  }

  enrollStudent(): Course {
    return new Course({
      ...this.props,
      enrollmentsCount: this.props.enrollmentsCount + 1,
      updatedAt: new Date(),
    })
  }

  isDeleted(): boolean {
    return this.props.deletedAt !== undefined
  }

  markAsCreated(): Course {
    this.collectEvent(new CourseCreatedEvent(this.id))
    return this
  }

  markDeleted(date: Date = new Date()): Course {
    const updated = new Course({
      ...this.props,
      deletedAt: date,
      updatedAt: date,
    })
    updated.collectEvent(new CourseDeletedEvent(updated.id))
    return updated
  }

  markLessonReordered(lessonId: string, moduleId: string): Course {
    const updated = new Course({
      ...this.props,
      updatedAt: new Date(),
    })
    updated.collectEvent(new LessonReorderedEvent(this.id, lessonId, moduleId))
    return updated
  }

  markModuleReordered(moduleId: string): Course {
    const updated = new Course({
      ...this.props,
      updatedAt: new Date(),
    })
    updated.collectEvent(new ModuleReorderedEvent(this.id, moduleId))
    return updated
  }

  removeModule(): Course {
    return new Course({
      ...this.props,
      modulesCount: Math.max(0, this.props.modulesCount - 1),
      updatedAt: new Date(),
    })
  }

  toPrimitives() {
    return {
      categoryId: this.props.categoryId,
      coverURL: this.props.coverURL,
      createdAt: this.props.createdAt,
      deletedAt: this.props.deletedAt,
      description: this.props.description,
      enrollmentsCount: this.props.enrollmentsCount,
      id: this.props.id,
      lessonsCount: this.props.lessonsCount,
      modulesCount: this.props.modulesCount,
      price: this.props.price,
      rate: this.props.rate,
      status: this.props.status,
      title: this.props.title,
      updatedAt: this.props.updatedAt,
    }
  }

  updateDetails(input: {
    categoryId?: string
    coverURL?: string
    description?: string
    price?: number
    rate?: number
    status?: "draft" | "published"
    title?: string
  }): Course {
    const updated = new Course({
      ...this.props,
      categoryId: input.categoryId
        ? input.categoryId.trim()
        : this.props.categoryId,
      coverURL: input.coverURL ? input.coverURL.trim() : this.props.coverURL,
      description: input.description
        ? input.description.trim()
        : this.props.description,
      price: input.price ?? this.props.price,
      rate: input.rate ?? this.props.rate,
      status: input.status ?? this.props.status,
      title: input.title ? input.title.trim() : this.props.title,
      updatedAt: new Date(),
    })
    updated.collectEvent(new CourseUpdatedEvent(this.id))
    return updated
  }
}
