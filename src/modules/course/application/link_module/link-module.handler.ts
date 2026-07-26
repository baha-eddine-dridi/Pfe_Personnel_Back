import { Inject } from "@nestjs/common"
import { CommandHandler, ICommandHandler } from "@nestjs/cqrs"
import { Effect } from "effect"
import { Repositories } from "src/utils/constants"

import { CourseModuleNotFound } from "../../../../domain/course_module/errors/course-module-not-found"
import { LinkedModuleNotFoundError } from "../../../../domain/course_module/errors/linked-module-not-found"
import type { CourseRepository } from "../../../../infrastructure/course/course.repository"
import { LinkModuleCommand } from "./link-module.command"

@CommandHandler(LinkModuleCommand)
export class LinkModuleHandler implements ICommandHandler<LinkModuleCommand> {
  constructor(
    @Inject(Repositories.COURSE)
    private readonly courseRepository: CourseRepository,
  ) {}

  async execute(command: LinkModuleCommand) {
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

      let updated = courseModule

      if (command.nextModuleId !== undefined) {
        if (command.nextModuleId) {
          const nextModule = yield* _(
            self.courseRepository.findModuleById(command.nextModuleId),
          )
          if (!nextModule) {
            return yield* _(
              Effect.fail(
                new LinkedModuleNotFoundError({
                  moduleId: command.nextModuleId,
                }),
              ),
            )
          }
        }
        updated = updated.linkNext(command.nextModuleId || undefined)
      }

      if (command.previousModuleId !== undefined) {
        if (command.previousModuleId) {
          const prevModule = yield* _(
            self.courseRepository.findModuleById(command.previousModuleId),
          )
          if (!prevModule) {
            return yield* _(
              Effect.fail(
                new LinkedModuleNotFoundError({
                  moduleId: command.previousModuleId,
                }),
              ),
            )
          }
        }
        updated = updated.linkPrevious(command.previousModuleId || undefined)
      }

      yield* _(self.courseRepository.saveModule(updated))
    })
  }
}
