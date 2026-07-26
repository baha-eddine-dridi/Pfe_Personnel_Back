import { Inject } from "@nestjs/common"
import { CommandHandler, ICommandHandler } from "@nestjs/cqrs"
import { Effect } from "effect"
import { Types } from "mongoose"
import { Course } from "src/domain/course/course"
import type { CourseRepository } from "src/infrastructure/course/course.repository"
import { Repositories } from "src/utils/constants"

import { CreateCourseCommand } from "./create-course.command"

@CommandHandler(CreateCourseCommand)
export class CreateCourseHandler implements ICommandHandler<CreateCourseCommand> {
  constructor(
    @Inject(Repositories.COURSE)
    private readonly courseRepository: CourseRepository,
  ) {}

  async execute(command: CreateCourseCommand) {
    const self = this

    return Effect.gen(function* (_) {
      const course = yield* _(
        Course.create({
          categoryId: command.categoryId,
          coverURL: command.coverUrl,
          description: command.description,
          id: new Types.ObjectId().toString(),
          price: command.price,
          rate: command.rate,
          status: command.status,
          title: command.title,
        }),
      )

      course.markAsCreated()

      yield* _(self.courseRepository.save(course))

      const primitives = course.toPrimitives()

      return {
        categoryId: primitives.categoryId,
        courseId: course.id,
        description: primitives.description,
        price: primitives.price,
        rate: primitives.rate,
        status: primitives.status,
        title: primitives.title,
      }
    })
  }
}
