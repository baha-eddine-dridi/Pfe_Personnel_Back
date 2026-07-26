import { Inject } from "@nestjs/common"
import { CommandHandler, ICommandHandler } from "@nestjs/cqrs"
import { Effect } from "effect"
import { Repositories } from "src/utils/constants"

import { LessonNotFoundError } from "../../../../domain/lesson/errors/lesson-not-found"
import type { CourseRepository } from "../../../../infrastructure/course/course.repository"
import { DeleteLessonCommand } from "./delete-lesson.command"

@CommandHandler(DeleteLessonCommand)
export class DeleteLessonHandler implements ICommandHandler<DeleteLessonCommand> {
  constructor(
    @Inject(Repositories.COURSE)
    private readonly courseRepository: CourseRepository,
  ) {}

  async execute(command: DeleteLessonCommand) {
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

      const lessonDetails = lesson.toPrimitives()

      if (lessonDetails.previousLessonId) {
        const previousLesson = yield* _(
          self.courseRepository.findLessonById(lessonDetails.previousLessonId),
        )
        if (previousLesson) {
          yield* _(
            self.courseRepository.saveLesson(
              previousLesson.linkNext(lessonDetails.nextLessonId),
            ),
          )
        }
      }

      if (lessonDetails.nextLessonId) {
        const nextLesson = yield* _(
          self.courseRepository.findLessonById(lessonDetails.nextLessonId),
        )
        if (nextLesson) {
          yield* _(
            self.courseRepository.saveLesson(
              nextLesson.linkPrevious(lessonDetails.previousLessonId),
            ),
          )
        }
      }

      // Update module lesson count
      const courseModule = yield* _(
        self.courseRepository.findModuleById(lessonDetails.moduleId),
      )
      if (courseModule) {
        const updatedModule = courseModule.removeLesson()
        yield* _(self.courseRepository.saveModule(updatedModule))
      }

      yield* _(self.courseRepository.deleteLesson(command.lessonId))
    })
  }
}
