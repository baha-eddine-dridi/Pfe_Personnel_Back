import { Inject } from "@nestjs/common"
import { CommandHandler, ICommandHandler } from "@nestjs/cqrs"
import { Effect } from "effect"
import { Repositories } from "src/utils/constants"

import { LessonNotFoundError } from "../../../../domain/lesson/errors/lesson-not-found"
import type { Lesson } from "../../../../domain/lesson/lesson"
import type { CourseRepository } from "../../../../infrastructure/course/course.repository"
import { ChangeLessonPositionCommand } from "./change-lesson-position.command"

function buildOrderedLessons(lessons: Lesson[]): Lesson[] {
  const map = new Map(lessons.map((l) => [l.toPrimitives().id, l]))
  const head = lessons.find((l) => !l.toPrimitives().previousLessonId)
  const ordered: Lesson[] = []
  const visited = new Set<string>()
  let current = head
  while (current) {
    const currentId = current.toPrimitives().id
    if (visited.has(currentId)) break
    visited.add(currentId)
    ordered.push(current)
    const p = current.toPrimitives()
    current = p.nextLessonId ? map.get(p.nextLessonId) : undefined
  }
  return [
    ...ordered,
    ...lessons.filter((lesson) => !visited.has(lesson.toPrimitives().id)),
  ]
}

@CommandHandler(ChangeLessonPositionCommand)
export class ChangeLessonPositionHandler implements ICommandHandler<ChangeLessonPositionCommand> {
  constructor(
    @Inject(Repositories.COURSE)
    private readonly courseRepository: CourseRepository,
  ) {}

  async execute(command: ChangeLessonPositionCommand) {
    const self = this

    return Effect.gen(function* (_) {
      const lesson = yield* _(
        self.courseRepository.findLessonById(command.lessonId),
      )

      if (!lesson) {
        return yield* _(
          Effect.fail(new LessonNotFoundError({ lessonId: command.lessonId })),
        )
      }

      const primitives = lesson.toPrimitives()

      // Load all lessons for the module and build ordered list
      const allLessons = yield* _(
        self.courseRepository.findLessonsByModuleId(primitives.moduleId),
      )
      const ordered = buildOrderedLessons(allLessons)
      const currentIndex = ordered.findIndex(
        (l) => l.toPrimitives().id === command.lessonId,
      )
      const targetIndex = Math.max(
        0,
        Math.min(command.targetIndex, Math.max(ordered.length - 1, 0)),
      )

      if (currentIndex === targetIndex || currentIndex === -1) {
        return
      }

      // Remove current lesson from the ordered list
      const filtered = ordered.filter(
        (l) => l.toPrimitives().id !== command.lessonId,
      )

      // Resolve targetIndex to afterLessonId
      const afterLessonId =
        targetIndex > 0
          ? filtered[targetIndex - 1]?.toPrimitives().id
          : undefined

      // Unlink from current position
      if (primitives.previousLessonId) {
        const prev = yield* _(
          self.courseRepository.findLessonById(primitives.previousLessonId),
        )
        if (prev) {
          yield* _(
            self.courseRepository.saveLesson(
              prev.linkNext(primitives.nextLessonId),
            ),
          )
        }
      }
      if (primitives.nextLessonId) {
        const next = yield* _(
          self.courseRepository.findLessonById(primitives.nextLessonId),
        )
        if (next) {
          yield* _(
            self.courseRepository.saveLesson(
              next.linkPrevious(primitives.previousLessonId),
            ),
          )
        }
      }

      // Insert after the resolved lesson
      if (afterLessonId) {
        const after = yield* _(
          self.courseRepository.findLessonById(afterLessonId),
        )
        if (!after) {
          return yield* _(
            Effect.fail(new LessonNotFoundError({ lessonId: afterLessonId })),
          )
        }

        const afterPrimitives = after.toPrimitives()
        const nextOfAfter = afterPrimitives.nextLessonId

        yield* _(
          self.courseRepository.saveLesson(after.linkNext(command.lessonId)),
        )

        let updated = lesson.linkPrevious(afterLessonId)
        updated = updated.linkNext(nextOfAfter)
        yield* _(self.courseRepository.saveLesson(updated))

        if (nextOfAfter) {
          const nextLes = yield* _(
            self.courseRepository.findLessonById(nextOfAfter),
          )
          if (nextLes) {
            yield* _(
              self.courseRepository.saveLesson(
                nextLes.linkPrevious(command.lessonId),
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
            self.courseRepository.saveLesson(
              currentHead.linkPrevious(command.lessonId),
            ),
          )
          const updated = lesson.linkPrevious(undefined).linkNext(headId)
          yield* _(self.courseRepository.saveLesson(updated))
        } else {
          const updated = lesson.linkPrevious(undefined).linkNext(undefined)
          yield* _(self.courseRepository.saveLesson(updated))
        }
      }

      // Emit domain event via Course aggregate
      const parentModule = yield* _(
        self.courseRepository.findModuleById(primitives.moduleId),
      )
      if (parentModule) {
        const modulePrimitives = parentModule.toPrimitives()
        const course = yield* _(
          self.courseRepository.findById(modulePrimitives.courseId),
        )
        if (course) {
          yield* _(
            self.courseRepository.save(
              course.markLessonReordered(command.lessonId, primitives.moduleId),
            ),
          )
        }
      }
    })
  }
}
