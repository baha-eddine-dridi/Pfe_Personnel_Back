import { Inject } from "@nestjs/common"
import { CommandHandler, ICommandHandler } from "@nestjs/cqrs"
import { Effect } from "effect"
import { Types } from "mongoose"
import { Repositories } from "src/utils/constants"

import { CourseNotFoundError } from "../../../../domain/course/errors/course-not-found"
import { CourseModule } from "../../../../domain/course_module/course-module"
import type { CourseRepository } from "../../../../infrastructure/course/course.repository"
import { AddModuleCommand } from "./add-module.command"

function findTailModule(modules: CourseModule[]): CourseModule | undefined {
  return modules.find((m) => !m.toPrimitives().nextModuleId)
}

@CommandHandler(AddModuleCommand)
export class AddModuleHandler implements ICommandHandler<AddModuleCommand> {
  constructor(
    @Inject(Repositories.COURSE)
    private readonly courseRepository: CourseRepository,
  ) {}

  async execute(command: AddModuleCommand) {
    const self = this

    return Effect.gen(function* (_) {
      const course = yield* _(self.courseRepository.findById(command.courseId))

      if (!course) {
        return yield* _(
          Effect.fail(new CourseNotFoundError({ courseId: command.courseId })),
        )
      }

      const modules = yield* _(
        self.courseRepository.findModulesByCourseId(command.courseId),
      )
      const tailModule = findTailModule(modules)
      const tailModuleId = tailModule?.toPrimitives().id

      const moduleId = new Types.ObjectId().toString()
      const courseModule = yield* _(
        CourseModule.create({
          courseId: command.courseId,
          id: moduleId,
          previousModuleId: tailModuleId,
          title: command.title,
        }),
      )

      yield* _(self.courseRepository.saveModule(courseModule))

      if (tailModule) {
        yield* _(self.courseRepository.saveModule(tailModule.linkNext(moduleId)))
      }

      const updated = course.addModule(moduleId)
      yield* _(self.courseRepository.save(updated))

      const modulePrimitives = courseModule.toPrimitives()
      return {
        courseId: updated.id,
        moduleId: modulePrimitives.id,
        title: modulePrimitives.title,
      }
    })
  }
}
