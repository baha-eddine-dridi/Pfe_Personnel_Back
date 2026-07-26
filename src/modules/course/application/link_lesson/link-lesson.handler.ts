import { Inject } from "@nestjs/common"
import { CommandHandler, ICommandHandler } from "@nestjs/cqrs"
import { Effect } from "effect"
import { Repositories } from "src/utils/constants"

import { LessonNotFoundError } from "../../../../domain/lesson/errors/lesson-not-found"
import { LinkedLessonNotFoundError } from "../../../../domain/lesson/errors/linked-lesson-not-found"
import type { CourseRepository } from "../../../../infrastructure/course/course.repository"
import { LinkLessonCommand } from "./link-lesson.command"

@CommandHandler(LinkLessonCommand)
export class LinkLessonHandler implements ICommandHandler<LinkLessonCommand> {
  constructor(
    @Inject(Repositories.COURSE)
    private readonly courseRepository: CourseRepository,
  ) {}

  async execute(command: LinkLessonCommand) {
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

      let updated = lesson

      if (command.nextLessonId !== undefined) {
        if (command.nextLessonId) {
          const nextLesson = yield* _(
            self.courseRepository.findLessonById(command.nextLessonId),
          )
          if (!nextLesson) {
            return yield* _(
              Effect.fail(
                new LinkedLessonNotFoundError({
                  lessonId: command.nextLessonId,
                }),
              ),
            )
          }
        }
        updated = updated.linkNext(command.nextLessonId || undefined)
      }

      if (command.previousLessonId !== undefined) {
        if (command.previousLessonId) {
          const prevLesson = yield* _(
            self.courseRepository.findLessonById(command.previousLessonId),
          )
          if (!prevLesson) {
            return yield* _(
              Effect.fail(
                new LinkedLessonNotFoundError({
                  lessonId: command.previousLessonId,
                }),
              ),
            )
          }
        }
        updated = updated.linkPrevious(command.previousLessonId || undefined)
      }

      yield* _(self.courseRepository.saveLesson(updated))
    })
  }
}
