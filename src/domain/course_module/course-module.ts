import { Effect, ParseResult, Schema } from "effect"

import { CourseModuleDetailsValidationError } from "./errors/course-module-details-validation"

export type CourseModuleCreateInput = {
  courseId: string
  createdAt?: Date
  id: string
  lessonsCount?: number
  nextModuleId?: string
  previousModuleId?: string
  title: string
  updatedAt?: Date
}

export type CourseModuleFactoryResult = Effect.Effect<
  CourseModule,
  CourseModuleDetailsValidationError,
  never
>

export type CourseModuleProps = {
  courseId: string
  createdAt: Date
  id: string
  lessonsCount: number
  nextModuleId?: string
  previousModuleId?: string
  title: string
  updatedAt: Date
}

const CourseModuleCreateSchema = Schema.Struct({
  courseId: Schema.NonEmptyString,
  createdAt: Schema.optional(Schema.DateFromSelf),
  id: Schema.NonEmptyString,
  lessonsCount: Schema.optional(
    Schema.Number.pipe(Schema.greaterThanOrEqualTo(0)),
  ),
  nextModuleId: Schema.optional(Schema.String),
  previousModuleId: Schema.optional(Schema.String),
  title: Schema.NonEmptyString,
  updatedAt: Schema.optional(Schema.DateFromSelf),
})

export class CourseModule {
  private constructor(private readonly props: CourseModuleProps) {}

  static create(input: CourseModuleCreateInput): CourseModuleFactoryResult {
    const decode = Schema.decode(CourseModuleCreateSchema, { errors: "all" })

    return Effect.mapError(
      Effect.map(decode(input), (validated) => {
        const now = new Date()

        return new CourseModule({
          courseId: validated.courseId.trim(),
          createdAt: validated.createdAt ?? now,
          id: validated.id.trim(),
          lessonsCount: validated.lessonsCount ?? 0,
          nextModuleId: validated.nextModuleId,
          previousModuleId: validated.previousModuleId,
          title: validated.title.trim(),
          updatedAt: validated.updatedAt ?? now,
        })
      }),
      (parseError) =>
        new CourseModuleDetailsValidationError({
          failures: Object.fromEntries(
            ParseResult.ArrayFormatter.formatErrorSync(parseError).map(
              (issue) => [issue.path.join("."), issue.message],
            ),
          ),
        }),
    )
  }

  addLesson(): CourseModule {
    return new CourseModule({
      ...this.props,
      lessonsCount: this.props.lessonsCount + 1,
      updatedAt: new Date(),
    })
  }

  linkNext(nextModuleId: string | undefined): CourseModule {
    return new CourseModule({
      ...this.props,
      nextModuleId,
      updatedAt: new Date(),
    })
  }

  linkPrevious(previousModuleId: string | undefined): CourseModule {
    return new CourseModule({
      ...this.props,
      previousModuleId,
      updatedAt: new Date(),
    })
  }

  removeLesson(): CourseModule {
    return new CourseModule({
      ...this.props,
      lessonsCount: Math.max(0, this.props.lessonsCount - 1),
      updatedAt: new Date(),
    })
  }

  rename(title: string): CourseModule {
    return new CourseModule({
      ...this.props,
      title,
      updatedAt: new Date(),
    })
  }

  toPrimitives() {
    return {
      courseId: this.props.courseId,
      createdAt: this.props.createdAt,
      id: this.props.id,
      lessonsCount: this.props.lessonsCount,
      nextModuleId: this.props.nextModuleId,
      previousModuleId: this.props.previousModuleId,
      title: this.props.title,
      updatedAt: this.props.updatedAt,
    }
  }
}
