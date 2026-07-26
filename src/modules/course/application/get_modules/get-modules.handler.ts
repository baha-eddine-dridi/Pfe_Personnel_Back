import { Inject } from "@nestjs/common"
import { IQueryHandler, QueryHandler } from "@nestjs/cqrs"
import { Effect } from "effect"
import { Repositories } from "src/utils/constants"

import { CourseModuleNotFound } from "../../../../domain/course_module/errors/course-module-not-found"
import type { CourseRepository } from "../../../../infrastructure/course/course.repository"
import { GetAllModulesQuery } from "./get-all-modules.query"
import { GetModuleByIdQuery } from "./get-module-by-id.query"
import { GetModulesByCourseQuery } from "./get-modules-by-course.query"

function orderModules<T extends { id: string; nextModuleId?: string; previousModuleId?: string }>(
  modules: T[],
): T[] {
  if (modules.length <= 1) return modules

  const byId = new Map(modules.map((m) => [m.id, m]))
  const head = modules.find((m) => !m.previousModuleId)
  if (!head) return modules

  const ordered: T[] = []
  const visited = new Set<string>()
  let current: T | undefined = head

  while (current && !visited.has(current.id)) {
    ordered.push(current)
    visited.add(current.id)
    current = current.nextModuleId ? byId.get(current.nextModuleId) : undefined
  }

  if (ordered.length !== modules.length) {
    const leftovers = modules.filter((m) => !visited.has(m.id))
    return [...ordered, ...leftovers]
  }

  return ordered
}

@QueryHandler(GetAllModulesQuery)
export class GetAllModulesHandler implements IQueryHandler<GetAllModulesQuery> {
  constructor(
    @Inject(Repositories.COURSE)
    private readonly courseRepository: CourseRepository,
  ) {}

  async execute() {
    const self = this
    return Effect.gen(function* (_) {
      const modules = yield* _(self.courseRepository.findAllModules())
      return modules.map((m) => m.toPrimitives())
    })
  }
}

@QueryHandler(GetModuleByIdQuery)
export class GetModuleByIdHandler implements IQueryHandler<GetModuleByIdQuery> {
  constructor(
    @Inject(Repositories.COURSE)
    private readonly courseRepository: CourseRepository,
  ) {}

  async execute(query: GetModuleByIdQuery) {
    const self = this
    return Effect.gen(function* (_) {
      const courseModule = yield* _(
        self.courseRepository.findModuleById(query.moduleId),
      )
      if (!courseModule) {
        return yield* _(
          Effect.fail(new CourseModuleNotFound({ moduleId: query.moduleId })),
        )
      }
      return courseModule.toPrimitives()
    })
  }
}

@QueryHandler(GetModulesByCourseQuery)
export class GetModulesByCourseHandler implements IQueryHandler<GetModulesByCourseQuery> {
  constructor(
    @Inject(Repositories.COURSE)
    private readonly courseRepository: CourseRepository,
  ) {}

  async execute(query: GetModulesByCourseQuery) {
    const self = this
    return Effect.gen(function* (_) {
      const modules = yield* _(
        self.courseRepository.findModulesByCourseId(query.courseId),
      )
      return orderModules(modules.map((m) => m.toPrimitives()))
    })
  }
}
