import { Inject } from "@nestjs/common"
import { CommandHandler, ICommandHandler } from "@nestjs/cqrs"
import { Effect } from "effect"
import { Repositories } from "src/utils/constants"

import { CourseModuleNotFound } from "../../../../domain/course_module/errors/course-module-not-found"
import type { CourseRepository } from "../../../../infrastructure/course/course.repository"
import { RenameModuleCommand } from "./rename-module.command"

@CommandHandler(RenameModuleCommand)
export class RenameModuleHandler implements ICommandHandler<RenameModuleCommand> {
  constructor(
    @Inject(Repositories.COURSE)
    private readonly courseRepository: CourseRepository,
  ) {}

  async execute(command: RenameModuleCommand) {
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

      const updated = courseModule.rename(command.title)
      yield* _(self.courseRepository.saveModule(updated))
    })
  }
}
