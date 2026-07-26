import { Inject, Logger } from "@nestjs/common"
import { CommandHandler, ICommandHandler } from "@nestjs/cqrs"
import { InjectModel } from "@nestjs/mongoose"
import { Subscription } from "database/mongodb/models/subscription"
import { VoucherRequest } from "database/mongodb/models/voucher-request"
import { Effect } from "effect"
import { Model, Types } from "mongoose"
import { Repositories } from "src/utils/constants"

import { CohortNotFoundError } from "../../../../domain/cohort/errors/cohort-not-found"
import { NoEnrollmentError } from "../../../../domain/enrollment/errors/no-enrollment"
import type { CohortRepository } from "../../../../infrastructure/cohort/cohort.repository"
import type { EnrollmentRepository } from "../../../../infrastructure/enrollment/enrollment.repository"
import { ExpelStudentCommand } from "./expel-student.command"

@CommandHandler(ExpelStudentCommand)
export class ExpelStudentHandler implements ICommandHandler<ExpelStudentCommand> {
  private readonly logger = new Logger(ExpelStudentHandler.name)

  constructor(
    @Inject(Repositories.COHORT)
    private readonly cohortRepository: CohortRepository,
    @Inject(Repositories.ENROLLMENT)
    private readonly enrollmentRepository: EnrollmentRepository,
    @InjectModel(Subscription.name)
    private readonly subscriptionModel: Model<Subscription>,
    @InjectModel(VoucherRequest.name)
    private readonly voucherRequestModel: Model<VoucherRequest>,
  ) {}

  async execute(command: ExpelStudentCommand) {
    const self = this

    return Effect.gen(function* (_) {
      const cohort = yield* _(self.cohortRepository.findById(command.cohortId))

      if (!cohort) {
        return yield* _(
          Effect.fail(new CohortNotFoundError({ cohortId: command.cohortId })),
        )
      }

      const enrollment = yield* _(
        self.enrollmentRepository.findByIdAndCohort(
          command.enrollmentId,
          command.cohortId,
        ),
      )

      if (!enrollment) {
        return yield* _(
          Effect.fail(
            new NoEnrollmentError({
              cohortId: command.cohortId,
              studentId: command.enrollmentId,
            }),
          ),
        )
      }

      const enrollmentData = enrollment.toPrimitives()
      const updated = cohort.removeStudent(
        enrollmentData.studentId,
        command.enrollmentId,
      )

      yield* _(self.enrollmentRepository.softDelete(command.enrollmentId))
      yield* _(self.cohortRepository.save(updated))

      // Cascade: soft-delete subscription and voucher request for this student+course
      const cohortData = cohort.toPrimitives()
      const courseId = cohortData.courseId
      const studentId = enrollmentData.studentId

      yield* _(
        Effect.tryPromise({
          catch: (err) => {
            self.logger.error("Failed to cascade soft-delete on expulsion", err)
            return err
          },
          try: async () => {
            const now = new Date()
            // Soft-delete the subscription
            await self.subscriptionModel
              .updateMany(
                {
                  course: new Types.ObjectId(courseId),
                  deletedAt: { $exists: false },
                  student: new Types.ObjectId(studentId),
                } as any,
                { $set: { deletedAt: now } },
              )
              .exec()
            // Soft-delete any pending/approved voucher requests
            await self.voucherRequestModel
              .updateMany(
                {
                  course: new Types.ObjectId(courseId),
                  deletedAt: { $exists: false },
                  status: { $in: ["pending", "approved"] },
                  student: new Types.ObjectId(studentId),
                } as any,
                { $set: { deletedAt: now } },
              )
              .exec()
            self.logger.log(
              `Cascaded soft-delete: subscription + voucher request for student=${studentId}, course=${courseId}`,
            )
          },
        }).pipe(Effect.catchAll(() => Effect.void)),
      )

      return {
        cohortId: command.cohortId,
        enrollmentId: command.enrollmentId,
      }
    })
  }
}
