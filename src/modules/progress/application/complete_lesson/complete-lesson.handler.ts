import { Inject } from "@nestjs/common"
import { CommandHandler, ICommandHandler } from "@nestjs/cqrs"
import { Effect } from "effect"
import { Repositories } from "src/utils/constants"
import { GamificationService } from "src/modules/gamification/gamification.service"

import { LessonNotFoundError } from "../../../../domain/lesson/errors/lesson-not-found"
import { LessonNotStartedError } from "../../../../domain/lesson_progress/errors/lesson-not-started"
import type { ProgressRepository } from "../../../../infrastructure/progress/progress.repository"
import { CompleteLessonCommand } from "./complete-lesson.command"

@CommandHandler(CompleteLessonCommand)
export class CompleteLessonHandler implements ICommandHandler<CompleteLessonCommand> {
  constructor(
    @Inject(Repositories.PROGRESS)
    private readonly progressRepository: ProgressRepository,
    private readonly gamificationService: GamificationService,
  ) {}

  async execute(command: CompleteLessonCommand) {
    const self = this

    return Effect.gen(function* (_) {
      // Fetch lesson details from DB (questionsCount is authoritative)
      const lessonDetails = yield* _(
        self.progressRepository.getLessonDetails(command.lessonId),
      )
      if (!lessonDetails) {
        return yield* _(
          Effect.fail(new LessonNotFoundError({ lessonId: command.lessonId })),
        )
      }

      const progress = yield* _(
        self.progressRepository.findLessonProgress(
          command.studentId,
          command.lessonId,
        ),
      )

      if (!progress) {
        return yield* _(
          Effect.fail(
            new LessonNotStartedError({
              lessonId: command.lessonId,
              studentId: command.studentId,
            }),
          ),
        )
      }

      const updated = yield* _(progress.complete(lessonDetails.questionsCount))

      yield* _(self.progressRepository.save(updated))

      yield* _(
        Effect.catchAll(
          Effect.tryPromise(() => self.gamificationService.awardLessonCompleted(command.studentId, command.lessonId)),
          () => Effect.succeed(null),
        ),
      )

      const primitives = updated.toPrimitives()

      return {
        completedAt: primitives.completedAt,
        lessonId: primitives.lessonId,
        progressId: updated.id,
        status: primitives.status,
        studentId: primitives.studentId,
      }
    })
  }
}
