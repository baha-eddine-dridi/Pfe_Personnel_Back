import { Inject } from "@nestjs/common"
import { CommandHandler, ICommandHandler } from "@nestjs/cqrs"
import { Effect } from "effect"
import { Repositories } from "src/utils/constants"

import { CourseModuleNotFound } from "../../../../domain/course_module/errors/course-module-not-found"
import type { CourseRepository } from "../../../../infrastructure/course/course.repository"
import { DeleteModuleCommand } from "./delete-module.command"

@CommandHandler(DeleteModuleCommand)
export class DeleteModuleHandler implements ICommandHandler<DeleteModuleCommand> {
  constructor(
    @Inject(Repositories.COURSE)
    private readonly courseRepository: CourseRepository,
  ) {}

  async execute(command: DeleteModuleCommand) {
    const self = this

    return Effect.gen(function* (_) {
      const courseModule = yield* _(
        self.courseRepository.findModuleById(command.moduleId),
      )

      if (!courseModule) {
        return yield* _(
          Effect.fail(new CourseModuleNotFound({ moduleId: command.moduleId })),
        )
      }

      const primitives = courseModule.toPrimitives()

      // Relink neighbors to close the gap in the linked list
      if (primitives.previousModuleId) {
        const prev = yield* _(
          self.courseRepository.findModuleById(primitives.previousModuleId),
        )
        if (prev) {
          yield* _(
            self.courseRepository.saveModule(
              prev.linkNext(primitives.nextModuleId),
            ),
          )
        }
      }
      if (primitives.nextModuleId) {
        const next = yield* _(
          self.courseRepository.findModuleById(primitives.nextModuleId),
        )
        if (next) {
          yield* _(
            self.courseRepository.saveModule(
              next.linkPrevious(primitives.previousModuleId),
            ),
          )
        }
      }

      // Decrement parent course modulesCount
      const course = yield* _(
        self.courseRepository.findById(primitives.courseId),
      )
      if (course) {
        yield* _(self.courseRepository.save(course.removeModule()))
      }

      yield* _(self.courseRepository.deleteLessonsByModuleId(command.moduleId))
      yield* _(self.courseRepository.deleteModule(command.moduleId))
    })
  }
}
