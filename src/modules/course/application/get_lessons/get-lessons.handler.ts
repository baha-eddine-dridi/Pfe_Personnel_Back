import { Inject } from "@nestjs/common"
import { IQueryHandler, QueryHandler } from "@nestjs/cqrs"
import { Effect } from "effect"
import { Repositories } from "src/utils/constants"

import { LessonNotFoundError } from "../../../../domain/lesson/errors/lesson-not-found"
import type { CourseRepository } from "../../../../infrastructure/course/course.repository"
import { GetAllLessonsQuery } from "./get-all-lessons.query"
import { GetLessonByIdQuery } from "./get-lesson-by-id.query"
import { GetLessonsByCourseQuery } from "./get-lessons-by-course.query"
import { GetLessonsByModuleQuery } from "./get-lessons-by-module.query"

function orderLinkedItems<T extends { id: string; nextLessonId?: string; previousLessonId?: string }>(
  lessons: T[],
): T[] {
  if (lessons.length <= 1) return lessons

  const byId = new Map(lessons.map((l) => [l.id, l]))
  const head = lessons.find((l) => !l.previousLessonId)
  if (!head) return lessons

  const ordered: T[] = []
  const visited = new Set<string>()
  let current: T | undefined = head

  while (current && !visited.has(current.id)) {
    ordered.push(current)
    visited.add(current.id)
    current = current.nextLessonId ? byId.get(current.nextLessonId) : undefined
  }

  if (ordered.length !== lessons.length) {
    const leftovers = lessons.filter((l) => !visited.has(l.id))
    return [...ordered, ...leftovers]
  }

  return ordered
}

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

  return ordered.length === modules.length
    ? ordered
    : [...ordered, ...modules.filter((m) => !visited.has(m.id))]
}

@QueryHandler(GetAllLessonsQuery)
export class GetAllLessonsHandler implements IQueryHandler<GetAllLessonsQuery> {
  constructor(
    @Inject(Repositories.COURSE)
    private readonly courseRepository: CourseRepository,
  ) {}

  async execute() {
    const self = this
    return Effect.gen(function* (_) {
      const lessons = yield* _(self.courseRepository.findAllLessons())
      return lessons.map((l) => l.toPrimitives())
    })
  }
}

@QueryHandler(GetLessonByIdQuery)
export class GetLessonByIdHandler implements IQueryHandler<GetLessonByIdQuery> {
  constructor(
    @Inject(Repositories.COURSE)
    private readonly courseRepository: CourseRepository,
  ) {}

  async execute(query: GetLessonByIdQuery) {
    const self = this
    return Effect.gen(function* (_) {
      const lesson = yield* _(
        self.courseRepository.findLessonById(query.lessonId),
      )
      if (!lesson) {
        return yield* _(
          Effect.fail(new LessonNotFoundError({ lessonId: query.lessonId })),
        )
      }
      return lesson.toPrimitives()
    })
  }
}

@QueryHandler(GetLessonsByModuleQuery)
export class GetLessonsByModuleHandler implements IQueryHandler<GetLessonsByModuleQuery> {
  constructor(
    @Inject(Repositories.COURSE)
    private readonly courseRepository: CourseRepository,
  ) {}

  async execute(query: GetLessonsByModuleQuery) {
    const self = this
    return Effect.gen(function* (_) {
      const lessons = yield* _(
        self.courseRepository.findLessonsByModuleId(query.moduleId),
      )
      return orderLinkedItems(lessons.map((l) => l.toPrimitives()))
    })
  }
}

@QueryHandler(GetLessonsByCourseQuery)
export class GetLessonsByCourseHandler implements IQueryHandler<GetLessonsByCourseQuery> {
  constructor(
    @Inject(Repositories.COURSE)
    private readonly courseRepository: CourseRepository,
  ) {}

  async execute(query: GetLessonsByCourseQuery) {
    const self = this
    return Effect.gen(function* (_) {
      const modules = yield* _(
        self.courseRepository.findModulesByCourseId(query.courseId),
      )
      const orderedModules = orderModules(modules.map((m) => m.toPrimitives()))
      const moduleIds = orderedModules.map((m) => m.id)
      if (moduleIds.length === 0) return []

      const lessonsByModule = yield* _(
        Effect.all(
          moduleIds.map((moduleId) =>
            self.courseRepository.findLessonsByModuleId(moduleId),
          ),
        ),
      )

      return lessonsByModule.flatMap((lessons) =>
        orderLinkedItems(lessons.map((l) => l.toPrimitives())),
      )
    })
  }
}
