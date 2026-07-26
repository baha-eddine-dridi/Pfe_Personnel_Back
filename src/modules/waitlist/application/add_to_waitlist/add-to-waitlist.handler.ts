import { Inject } from "@nestjs/common"
import { CommandHandler, ICommandHandler } from "@nestjs/cqrs"
import { Effect } from "effect"
import { Types } from "mongoose"
import { Repositories } from "src/utils/constants"

import { WaitlistEntryAlreadyExistsError } from "../../../../domain/waitlist/errors/waitlist-entry-already-exists"
import { WaitlistEntry } from "../../../../domain/waitlist/waitlist-entry"
import type { WaitlistRepository } from "../../../../infrastructure/waitlist/waitlist.repository"
import { AddToWaitlistCommand } from "./add-to-waitlist.command"

@CommandHandler(AddToWaitlistCommand)
export class AddToWaitlistHandler implements ICommandHandler<AddToWaitlistCommand> {
  constructor(
    @Inject(Repositories.WAITLIST)
    private readonly waitlistRepository: WaitlistRepository,
  ) {}

  async execute(command: AddToWaitlistCommand) {
    const self = this

    return Effect.gen(function* (_) {
      // Rule 1: a student can only have one pending entry per course
      const existing = yield* _(
        self.waitlistRepository.findPendingByStudentAndCourse(
          command.studentId,
          command.courseId,
        ),
      )

      if (existing) {
        return yield* _(
          Effect.fail(
            new WaitlistEntryAlreadyExistsError({
              courseId: command.courseId,
              studentId: command.studentId,
            }),
          ),
        )
      }

      const entry = yield* _(
        WaitlistEntry.create({
          courseId: command.courseId,
          id: new Types.ObjectId().toString(),
          studentId: command.studentId,
        }),
      )

      yield* _(self.waitlistRepository.save(entry))

      const primitives = entry.toPrimitives()

      return {
        courseId: primitives.courseId,
        status: primitives.status,
        studentId: primitives.studentId,
        waitlistEntryId: entry.id,
      }
    })
  }
}
