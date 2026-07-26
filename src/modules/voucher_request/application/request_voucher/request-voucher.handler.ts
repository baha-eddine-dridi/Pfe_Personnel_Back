import { Inject } from "@nestjs/common"
import { CommandHandler, ICommandHandler } from "@nestjs/cqrs"
import { Effect } from "effect"

import { StudentAlreadyEnrolledError } from "../../../../domain/enrollment/errors/student-already-enrolled"
import { VoucherRequestAlreadyExist } from "../../../../domain/voucher_request/errors/voucher-request-already-exist"
import { VoucherRequest } from "../../../../domain/voucher_request/voucher-request"
import type { EnrollmentRepository } from "../../../../infrastructure/enrollment/enrollment.repository"
import { VoucherRequestRepository } from "../../../../infrastructure/voucher_request/voucher-request.repository"
import { Repositories } from "../../../../utils/constants"
import { RequestVoucherCommand } from "./request-voucher.command"

@CommandHandler(RequestVoucherCommand)
export class RequestVoucherHandler implements ICommandHandler<RequestVoucherCommand> {
  constructor(
    @Inject(Repositories.VOUCHER_REQUEST)
    private readonly voucherRequestRepository: VoucherRequestRepository,
    @Inject(Repositories.ENROLLMENT)
    private readonly enrollmentRepository: EnrollmentRepository,
  ) {}

  async execute(command: RequestVoucherCommand) {
    const self = this

    return Effect.gen(function* () {
      // Check if student is already enrolled for this course before allowing voucher request
      const alreadyEnrolled =
        yield* self.enrollmentRepository.existsByStudentAndCourse(
          command.studentId,
          command.courseId,
        )

      if (alreadyEnrolled) {
        return yield* Effect.fail(
          new StudentAlreadyEnrolledError({
            courseId: command.courseId,
            studentId: command.studentId,
          }),
        )
      }

      const existingVoucherRequest =
        yield* self.voucherRequestRepository.findRequest({
          courseId: command.courseId,
          status: "pending",
          studentId: command.studentId,
        })

      if (existingVoucherRequest) {
        return yield* Effect.fail(new VoucherRequestAlreadyExist())
      }

      const voucherRequest = yield* VoucherRequest.create({
        courseId: command.courseId,
        planId: command.planId,
        requestedAt: new Date(),
        status: "pending",
        studentId: command.studentId,
      })

      yield* self.voucherRequestRepository.save(voucherRequest)

      return {
        courseId: command.courseId,
        studentId: command.studentId,
      }
    })
  }
}
