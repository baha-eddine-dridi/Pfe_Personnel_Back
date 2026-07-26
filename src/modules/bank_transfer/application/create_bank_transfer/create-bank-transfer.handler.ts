import { Inject } from "@nestjs/common"
import { CommandHandler, ICommandHandler } from "@nestjs/cqrs"
import { Effect } from "effect"
import { Types } from "mongoose"
import { Repositories } from "src/utils/constants"

import { BankTransfer } from "../../../../domain/bank_transfer/bank-transfer"
import { StudentAlreadyEnrolledError } from "../../../../domain/enrollment/errors/student-already-enrolled"
import type { BankTransferRepository } from "../../../../infrastructure/bank_transfer/bank-transfer.repository"
import type { EnrollmentRepository } from "../../../../infrastructure/enrollment/enrollment.repository"
import { CreateBankTransferCommand } from "./create-bank-transfer.command"

@CommandHandler(CreateBankTransferCommand)
export class CreateBankTransferHandler implements ICommandHandler<CreateBankTransferCommand> {
  constructor(
    @Inject(Repositories.BANK_TRANSFER)
    private readonly bankTransferRepository: BankTransferRepository,
    @Inject(Repositories.ENROLLMENT)
    private readonly enrollmentRepository: EnrollmentRepository,
  ) {}

  async execute(command: CreateBankTransferCommand) {
    const self = this

    return Effect.gen(function* (_) {
      // Check if student is already enrolled for this course
      const alreadyEnrolled = yield* _(
        self.enrollmentRepository.existsByStudentAndCourse(
          command.studentId,
          command.courseId,
        ),
      )

      if (alreadyEnrolled) {
        return yield* _(
          Effect.fail(
            new StudentAlreadyEnrolledError({
              courseId: command.courseId,
              studentId: command.studentId,
            }),
          ),
        )
      }

      // Check if there is already a PENDING bank transfer for this student+course
      const existing = yield* _(
        self.bankTransferRepository.findPendingByStudentAndCourse(
          command.studentId,
          command.courseId,
        ),
      )

      if (existing) {
        return yield* _(
          Effect.fail({
            _tag: "BankTransferAlreadyExists" as const,
            courseId: command.courseId,
            studentId: command.studentId,
          }),
        )
      }

      const bankTransferId = new Types.ObjectId().toString()

      const bankTransfer = yield* _(
        BankTransfer.create({
          bankTransferDocumentURL: command.bankTransferDocumentURL,
          courseId: command.courseId,
          id: bankTransferId,
          planId: command.planId,
          studentId: command.studentId,
        }),
      )

      yield* _(self.bankTransferRepository.save(bankTransfer))

      return {
        bankTransferId: bankTransfer.id,
        courseId: command.courseId,
        planId: command.planId,
        studentId: command.studentId,
      }
    })
  }
}
