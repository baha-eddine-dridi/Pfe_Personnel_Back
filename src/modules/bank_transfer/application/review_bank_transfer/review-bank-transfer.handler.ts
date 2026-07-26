import { Inject } from "@nestjs/common"
import { CommandHandler, ICommandHandler } from "@nestjs/cqrs"
import { Effect } from "effect"
import { Repositories } from "src/utils/constants"

import { BankTransferAlreadyReviewedError } from "../../../../domain/bank_transfer/errors/bank-transfer-already-reviewed"
import { BankTransferNotFoundError } from "../../../../domain/bank_transfer/errors/bank-transfer-not-found"
import { StudentAlreadyEnrolledError } from "../../../../domain/enrollment/errors/student-already-enrolled"
import type { BankTransferRepository } from "../../../../infrastructure/bank_transfer/bank-transfer.repository"
import type { EnrollmentRepository } from "../../../../infrastructure/enrollment/enrollment.repository"
import { ReviewBankTransferCommand } from "./review-bank-transfer.command"

@CommandHandler(ReviewBankTransferCommand)
export class ReviewBankTransferHandler implements ICommandHandler<ReviewBankTransferCommand> {
  constructor(
    @Inject(Repositories.BANK_TRANSFER)
    private readonly bankTransferRepository: BankTransferRepository,
    @Inject(Repositories.ENROLLMENT)
    private readonly enrollmentRepository: EnrollmentRepository,
  ) {}

  async execute(command: ReviewBankTransferCommand) {
    const self = this

    return Effect.gen(function* (_) {
      const bankTransfer = yield* _(
        self.bankTransferRepository.findById(command.bankTransferRequestId),
      )

      if (!bankTransfer) {
        return yield* _(
          Effect.fail(
            new BankTransferNotFoundError({
              bankTransferRequestId: command.bankTransferRequestId,
            }),
          ),
        )
      }

      const primitives = bankTransfer.toPrimitives()

      if (primitives.status !== "pending") {
        return yield* _(
          Effect.fail(
            new BankTransferAlreadyReviewedError({
              bankTransferRequestId: command.bankTransferRequestId,
              currentDecision: primitives.status,
            }),
          ),
        )
      }

      // Check if student is already enrolled for this course (only on approval)
      if (command.decision === "approved") {
        const alreadyEnrolled = yield* _(
          self.enrollmentRepository.existsByStudentAndCourse(
            primitives.studentId,
            primitives.courseId,
          ),
        )

        if (alreadyEnrolled) {
          return yield* _(
            Effect.fail(
              new StudentAlreadyEnrolledError({
                courseId: primitives.courseId,
                studentId: primitives.studentId,
              }),
            ),
          )
        }
      }

      const reviewed =
        command.decision === "approved"
          ? bankTransfer.approve()
          : bankTransfer.reject()

      yield* _(self.bankTransferRepository.save(reviewed))

      const reviewedPrimitives = reviewed.toPrimitives()

      return {
        bankTransferRequestId: reviewedPrimitives.id,
        decision: command.decision,
        subscriptionId: reviewedPrimitives.id,
      }
    })
  }
}
