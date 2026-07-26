import { Inject } from "@nestjs/common"
import { CommandHandler, ICommandHandler } from "@nestjs/cqrs"
import { Effect } from "effect"
import { Types } from "mongoose"
import { Repositories } from "src/utils/constants"

import { CohortNotFoundError } from "../../../../domain/cohort/errors/cohort-not-found"
import { Enrollment } from "../../../../domain/enrollment/enrollment"
import type { CohortRepository } from "../../../../infrastructure/cohort/cohort.repository"
import type { EnrollmentRepository } from "../../../../infrastructure/enrollment/enrollment.repository"
import { EnrollStudentCommand } from "./enroll-student.command"

@CommandHandler(EnrollStudentCommand)
export class EnrollStudentHandler implements ICommandHandler<EnrollStudentCommand> {
  constructor(
    @Inject(Repositories.COHORT)
    private readonly cohortRepository: CohortRepository,
    @Inject(Repositories.ENROLLMENT)
    private readonly enrollmentRepository: EnrollmentRepository,
  ) {}

  async execute(command: EnrollStudentCommand) {
    const self = this

    return Effect.gen(function* (_) {
      const cohort = yield* _(self.cohortRepository.findById(command.cohortId))

      if (!cohort) {
        return yield* _(
          Effect.fail(new CohortNotFoundError({ cohortId: command.cohortId })),
        )
      }

      // Idempotency guard: skip if student is already enrolled in this cohort
      const existingEnrollment = yield* _(
        self.enrollmentRepository.findByStudentAndCohort(
          command.studentId,
          command.cohortId,
        ),
      )

      if (existingEnrollment) {
        return {
          cohortId: cohort.id,
          enrollmentId: existingEnrollment.id,
          studentId: command.studentId,
        }
      }

      const enrollment = yield* _(
        Enrollment.create({
          cohortId: cohort.id,
          id: new Types.ObjectId().toString(),
          studentId: command.studentId,
          subscriptionId: command.subscriptionId,
        }),
      )

      yield* _(self.enrollmentRepository.save(enrollment))

      return {
        cohortId: cohort.id,
        enrollmentId: enrollment.id,
        studentId: command.studentId,
      }
    })
  }
}
