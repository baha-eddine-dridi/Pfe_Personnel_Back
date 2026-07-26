import { Inject } from "@nestjs/common"
import { CommandHandler, ICommandHandler } from "@nestjs/cqrs"
import { Effect } from "effect"
import { Repositories } from "src/utils/constants"

import { CourseNotFoundError } from "../../../../domain/course/errors/course-not-found"
import type { CourseRepository } from "../../../../infrastructure/course/course.repository"
import { UpdateCourseCommand } from "./update-course.command"

@CommandHandler(UpdateCourseCommand)
export class UpdateCourseHandler implements ICommandHandler<UpdateCourseCommand> {
  constructor(
    @Inject(Repositories.COURSE)
    private readonly courseRepository: CourseRepository,
  ) {}

  async execute(command: UpdateCourseCommand) {
    const self = this

    return Effect.gen(function* (_) {
      const course = yield* _(self.courseRepository.findById(command.courseId))

      if (!course) {
        return yield* _(
          Effect.fail(new CourseNotFoundError({ courseId: command.courseId })),
        )
      }

      const updated = course.updateDetails({
        categoryId: command.categoryId,
        coverURL: command.coverUrl,
        description: command.description,
        price: command.price,
        rate: command.rate,
        status: command.status,
        title: command.title,
      })

      yield* _(self.courseRepository.save(updated))

      const primitives = updated.toPrimitives()

      return {
        categoryId: primitives.categoryId,
        courseId: updated.id,
        description: primitives.description,
        price: primitives.price,
        rate: primitives.rate,
        status: primitives.status,
        title: primitives.title,
      }
    })
  }
}
