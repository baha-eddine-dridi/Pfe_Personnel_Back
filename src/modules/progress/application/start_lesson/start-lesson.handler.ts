import { Inject } from "@nestjs/common"
import { CommandHandler, ICommandHandler } from "@nestjs/cqrs"
import { Effect } from "effect"
import { Types } from "mongoose"
import { Repositories } from "src/utils/constants"

import { NoEnrollmentError } from "../../../../domain/enrollment/errors/no-enrollment"
import { LessonNotFoundError } from "../../../../domain/lesson/errors/lesson-not-found"
import { LessonAlreadyStartedError } from "../../../../domain/lesson_progress/errors/lesson-already-started"
import { PreviousLessonNotCompletedError } from "../../../../domain/lesson_progress/errors/previous-lesson-not-completed"
import { LessonProgress } from "../../../../domain/lesson_progress/lesson-progress"
import { ModuleProgress } from "../../../../domain/module_progress/module-progress"
import type { EnrollmentRepository } from "../../../../infrastructure/enrollment/enrollment.repository"
import type { ProgressRepository } from "../../../../infrastructure/progress/progress.repository"
import { StartLessonCommand } from "./start-lesson.command"

@CommandHandler(StartLessonCommand)
export class StartLessonHandler implements ICommandHandler<StartLessonCommand> {
  constructor(
    @Inject(Repositories.PROGRESS)
    private readonly progressRepository: ProgressRepository,
    @Inject(Repositories.ENROLLMENT)
    private readonly enrollmentRepository: EnrollmentRepository,
  ) {}

  async execute(command: StartLessonCommand) {
    const self = this

    return Effect.gen(function* (_) {
      // Fetch lesson details (validates existence + gets module info)
      const lessonDetails = yield* _(
        self.progressRepository.getLessonDetails(command.lessonId),
      )
      if (!lessonDetails) {
        return yield* _(
          Effect.fail(new LessonNotFoundError({ lessonId: command.lessonId })),
        )
      }

      // Verify student has an active enrollment for this cohort
      const enrollment = yield* _(
        self.enrollmentRepository.findByStudentAndCohort(
          command.studentId,
          command.cohortId,
        ),
      )

      if (!enrollment) {
        return yield* _(
          Effect.fail(
            new NoEnrollmentError({
              cohortId: command.cohortId,
              studentId: command.studentId,
            }),
          ),
        )
      }

      // Gate: if this lesson has a predecessor, verify it's completed
      if (lessonDetails.previousLesson) {
        const prevProgress = yield* _(
          self.progressRepository.findLessonProgress(
            command.studentId,
            lessonDetails.previousLesson,
          ),
        )
        const prevCompleted =
          prevProgress && prevProgress.toPrimitives().status === "completed"
        if (!prevCompleted) {
          return yield* _(
            Effect.fail(
              new PreviousLessonNotCompletedError({
                lessonId: command.lessonId,
                previousLessonId: lessonDetails.previousLesson,
                studentId: command.studentId,
              }),
            ),
          )
        }
      }

      const existing = yield* _(
        self.progressRepository.findLessonProgress(
          command.studentId,
          command.lessonId,
        ),
      )

      if (existing) {
        return yield* _(
          Effect.fail(
            new LessonAlreadyStartedError({
              lessonId: command.lessonId,
              studentId: command.studentId,
            }),
          ),
        )
      }

      const progress = yield* _(
        LessonProgress.create({
          cohortId: command.cohortId,
          courseId: command.courseId,
          id: new Types.ObjectId().toString(),
          lessonId: command.lessonId,
          studentId: command.studentId,
        }),
      )

      yield* _(self.progressRepository.save(progress))

      // Create module progress if not exists (first lesson of the module)
      const moduleId = lessonDetails.moduleId
      const existingModuleProgress = yield* _(
        self.progressRepository.findModuleProgress(command.studentId, moduleId),
      )
      if (!existingModuleProgress) {
        const moduleProgress = yield* _(
          ModuleProgress.create({
            cohortId: command.cohortId,
            completedLessonsCount: 0,
            courseId: command.courseId,
            id: new Types.ObjectId().toString(),
            moduleId,
            score: 0,
            status: "started",
            studentId: command.studentId,
          }),
        )
        yield* _(self.progressRepository.saveModuleProgress(moduleProgress))
      }

      const primitives = progress.toPrimitives()

      return {
        lessonId: primitives.lessonId,
        progressId: progress.id,
        startedAt: primitives.startedAt,
        status: primitives.status,
        studentId: primitives.studentId,
      }
    })
  }
}
