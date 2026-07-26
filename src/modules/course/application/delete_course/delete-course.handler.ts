import { Inject } from "@nestjs/common"
import { CommandHandler, ICommandHandler } from "@nestjs/cqrs"
import { Effect } from "effect"
import { Repositories } from "src/utils/constants"

import { CourseNotFoundError } from "../../../../domain/course/errors/course-not-found"
import type { CourseRepository } from "../../../../infrastructure/course/course.repository"
import { DeleteCourseCommand } from "./delete-course.command"

@CommandHandler(DeleteCourseCommand)
export class DeleteCourseHandler implements ICommandHandler<DeleteCourseCommand> {
  constructor(
    @Inject(Repositories.COURSE)
    private readonly courseRepository: CourseRepository,
  ) {}

  async execute(command: DeleteCourseCommand) {
    const self = this

    return Effect.gen(function* (_) {
      const course = yield* _(self.courseRepository.findById(command.courseId))

      if (!course) {
        return yield* _(
          Effect.fail(new CourseNotFoundError({ courseId: command.courseId })),
        )
      }

      const deleted = course.markDeleted()

      yield* _(self.courseRepository.save(deleted))

      return { courseId: deleted.id, deleted: true }
    })
  }
}
