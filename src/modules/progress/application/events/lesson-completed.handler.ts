import { Inject, Logger } from "@nestjs/common"
import { EventsHandler, IEventHandler } from "@nestjs/cqrs"
import { Effect } from "effect"
import { Types } from "mongoose"
import { Repositories } from "src/utils/constants"

import { LessonCompletedEvent } from "../../../../domain/lesson_progress/events/lesson-completed.event"
import { ModuleProgress } from "../../../../domain/module_progress/module-progress"
import type { ProgressRepository } from "../../../../infrastructure/progress/progress.repository"

/**
 * When a lesson is completed, update module progress:
 * - Create module progress if it doesn't exist
 * - Increment completedLessonsCount
 * - If all lessons in module are done → mark module as completed
 */
@EventsHandler(LessonCompletedEvent)
export class LessonCompletedHandler implements IEventHandler<LessonCompletedEvent> {
  private readonly logger = new Logger(LessonCompletedHandler.name)

  constructor(
    @Inject(Repositories.PROGRESS)
    private readonly progressRepository: ProgressRepository,
  ) {}

  async handle(event: LessonCompletedEvent): Promise<void> {
    this.logger.log(
      `Lesson completed: student ${event.studentId} completed lesson ${event.lessonId}`,
    )

    const result = await Effect.runPromiseExit(this.updateModuleProgress(event))
    if (result._tag === "Failure") {
      this.logger.error(
        `Failed to update module progress: ${JSON.stringify(result.cause)}`,
      )
    }
  }

  private updateModuleProgress(event: LessonCompletedEvent) {
    const self = this
    return Effect.gen(function* (_) {
      // Get lesson details to find its module
      const lessonDetails = yield* _(
        self.progressRepository.getLessonDetails(event.lessonId),
      )
      if (!lessonDetails) return

      const moduleId = lessonDetails.moduleId
      // Get total lessons count for this module
      const lessonsCount = yield* _(
        self.progressRepository.getModuleLessonsCount(moduleId),
      )

      // Find or create module progress
      let moduleProgress = yield* _(
        self.progressRepository.findModuleProgress(event.studentId, moduleId),
      )

      if (!moduleProgress) {
        // Create module progress
        moduleProgress = yield* _(
          ModuleProgress.create({
            cohortId: event.cohortId,
            completedLessonsCount: 0,
            courseId: event.courseId,
            id: new Types.ObjectId().toString(),
            moduleId,
            score: 0,
            status: "started",
            studentId: event.studentId,
          }),
        )
      }

      // Complete the lesson within the module
      const updated = moduleProgress.completeLesson({
        gainedScore: 0,
        lessonsCount,
      })

      yield* _(self.progressRepository.saveModuleProgress(updated))

      if (updated.isCompleted()) {
        self.logger.log(
          `Module ${moduleId} completed by student ${event.studentId}`,
        )
      }
    })
  }
}
