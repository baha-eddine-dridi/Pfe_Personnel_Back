import { Inject } from "@nestjs/common"
import { CommandHandler, ICommandHandler } from "@nestjs/cqrs"
import { Effect } from "effect"
import { Repositories } from "src/utils/constants"

import { LessonNotFoundError } from "../../../../domain/lesson/errors/lesson-not-found"
import type { CourseRepository } from "../../../../infrastructure/course/course.repository"
import { UpdateLessonCommand } from "./update-lesson.command"

@CommandHandler(UpdateLessonCommand)
export class UpdateLessonHandler implements ICommandHandler<UpdateLessonCommand> {
  constructor(
    @Inject(Repositories.COURSE)
    private readonly courseRepository: CourseRepository,
  ) {}

  async execute(command: UpdateLessonCommand) {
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

      const updated = lesson.updateDetails({
        contentURL: command.contentURL,
        title: command.title,
      })
      yield* _(self.courseRepository.saveLesson(updated))
    })
  }
}
