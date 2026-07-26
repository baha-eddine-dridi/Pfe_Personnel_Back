import { Inject } from "@nestjs/common"
import { CommandHandler, ICommandHandler } from "@nestjs/cqrs"
import { Effect } from "effect"
import { Repositories } from "src/utils/constants"

import { CourseNotFoundError } from "../../../../domain/course/errors/course-not-found"
import type { CourseModule } from "../../../../domain/course_module/course-module"
import { CourseModuleNotFound } from "../../../../domain/course_module/errors/course-module-not-found"
import type { CourseRepository } from "../../../../infrastructure/course/course.repository"
import { ChangeModulePositionCommand } from "./change-module-position.command"

function buildOrderedList(modules: CourseModule[]): CourseModule[] {
  const map = new Map(modules.map((m) => [m.toPrimitives().id, m]))
  const head = modules.find((m) => !m.toPrimitives().previousModuleId)
  const ordered: CourseModule[] = []
  const visited = new Set<string>()
  let current = head
  while (current) {
    const currentId = current.toPrimitives().id
    if (visited.has(currentId)) break
    visited.add(currentId)
    ordered.push(current)
    const p = current.toPrimitives()
    current = p.nextModuleId ? map.get(p.nextModuleId) : undefined
  }
  return [
    ...ordered,
    ...modules.filter((module) => !visited.has(module.toPrimitives().id)),
  ]
}

@CommandHandler(ChangeModulePositionCommand)
export class ChangeModulePositionHandler implements ICommandHandler<ChangeModulePositionCommand> {
  constructor(
    @Inject(Repositories.COURSE)
    private readonly courseRepository: CourseRepository,
  ) {}

  async execute(command: ChangeModulePositionCommand) {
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
      const course = yield* _(
        self.courseRepository.findById(primitives.courseId),
      )
      if (!course) {
        return yield* _(
          Effect.fail(
            new CourseNotFoundError({ courseId: primitives.courseId }),
          ),
        )
      }

      // Load all modules for the course and build ordered list
      const allModules = yield* _(
        self.courseRepository.findModulesByCourseId(primitives.courseId),
      )
      const ordered = buildOrderedList(allModules)
      const currentIndex = ordered.findIndex(
        (m) => m.toPrimitives().id === command.moduleId,
      )
      const targetIndex = Math.max(
        0,
        Math.min(command.targetIndex, Math.max(ordered.length - 1, 0)),
      )

      if (currentIndex === targetIndex || currentIndex === -1) {
        return
      }

      // Remove current module from the ordered list
      const filtered = ordered.filter(
        (m) => m.toPrimitives().id !== command.moduleId,
      )

      // Resolve targetIndex to afterModuleId
      const afterModuleId =
        targetIndex > 0
          ? filtered[targetIndex - 1]?.toPrimitives().id
          : undefined

      // Unlink from current position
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

      // Insert after the resolved module
      if (afterModuleId) {
        const after = yield* _(
          self.courseRepository.findModuleById(afterModuleId),
        )
        if (!after) {
          return yield* _(
            Effect.fail(new CourseModuleNotFound({ moduleId: afterModuleId })),
          )
        }

        const afterPrimitives = after.toPrimitives()
        const nextOfAfter = afterPrimitives.nextModuleId

        yield* _(
          self.courseRepository.saveModule(after.linkNext(command.moduleId)),
        )

        let updated = courseModule.linkPrevious(afterModuleId)
        updated = updated.linkNext(nextOfAfter)
        yield* _(self.courseRepository.saveModule(updated))

        if (nextOfAfter) {
          const nextMod = yield* _(
            self.courseRepository.findModuleById(nextOfAfter),
          )
          if (nextMod) {
            yield* _(
              self.courseRepository.saveModule(
                nextMod.linkPrevious(command.moduleId),
              ),
            )
          }
        }
      } else {
        // targetIndex 0 = move to first position
        const currentHead = filtered[0]
        if (currentHead) {
          const headId = currentHead.toPrimitives().id
          yield* _(
            self.courseRepository.saveModule(
              currentHead.linkPrevious(command.moduleId),
            ),
          )
          const updated = courseModule.linkPrevious(undefined).linkNext(headId)
          yield* _(self.courseRepository.saveModule(updated))
        } else {
          const updated = courseModule
            .linkPrevious(undefined)
            .linkNext(undefined)
          yield* _(self.courseRepository.saveModule(updated))
        }
      }

      // Emit domain event via Course aggregate
      yield* _(
        self.courseRepository.save(
          course.markModuleReordered(command.moduleId),
        ),
      )
    })
  }
}
