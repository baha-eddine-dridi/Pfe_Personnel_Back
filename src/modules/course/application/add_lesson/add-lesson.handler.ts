import { Inject } from "@nestjs/common"
import { CommandHandler, ICommandHandler } from "@nestjs/cqrs"
import { Effect } from "effect"
import { Types } from "mongoose"
import { Repositories } from "src/utils/constants"

import { CourseNotFoundError } from "../../../../domain/course/errors/course-not-found"
import { CourseModuleNotFound } from "../../../../domain/course_module/errors/course-module-not-found"
import { Lesson } from "../../../../domain/lesson/lesson"
import type { CourseRepository } from "../../../../infrastructure/course/course.repository"
import { AddLessonCommand } from "./add-lesson.command"

function findTailLesson(lessons: Lesson[]): Lesson | undefined {
  return lessons.find((l) => !l.toPrimitives().nextLessonId)
}

@CommandHandler(AddLessonCommand)
export class AddLessonHandler implements ICommandHandler<AddLessonCommand> {
  constructor(
    @Inject(Repositories.COURSE)
    private readonly courseRepository: CourseRepository,
  ) {}

  async execute(command: AddLessonCommand) {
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

      const courseId = courseModule.toPrimitives().courseId
      const course = yield* _(self.courseRepository.findById(courseId))

      if (!course) {
        return yield* _(Effect.fail(new CourseNotFoundError({ courseId })))
      }

      const lessons = yield* _(
        self.courseRepository.findLessonsByModuleId(command.moduleId),
      )
      const tailLesson = findTailLesson(lessons)
      const tailLessonId = tailLesson?.toPrimitives().id

      const lessonId = new Types.ObjectId().toString()
      const lesson = yield* _(
        Lesson.create({
          contentURL: command.contentURL,
          id: lessonId,
          moduleId: command.moduleId,
          previousLessonId: tailLessonId,
          title: command.title,
        }),
      )

      yield* _(self.courseRepository.saveLesson(lesson))

      if (tailLesson) {
        yield* _(self.courseRepository.saveLesson(tailLesson.linkNext(lessonId)))
      }

      const updatedModule = courseModule.addLesson()
      yield* _(self.courseRepository.saveModule(updatedModule))

      const updated = course.addLesson(lessonId, command.moduleId)
      yield* _(self.courseRepository.save(updated))

      const lessonPrimitives = lesson.toPrimitives()
      return {
        courseId: updated.id,
        lessonId: lessonPrimitives.id,
        moduleId: command.moduleId,
        title: lessonPrimitives.title,
      }
    })
  }
}
