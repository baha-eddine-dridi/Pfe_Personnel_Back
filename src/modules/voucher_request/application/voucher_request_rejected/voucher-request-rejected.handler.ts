import { Inject, Logger } from "@nestjs/common"
import { EventsHandler, IEventHandler } from "@nestjs/cqrs"
import { Effect } from "effect"

import { VoucherRequestRejectedEvent } from "../../../../domain/voucher_request/events/voucher-request-rejected"
import type { CourseRepository } from "../../../../infrastructure/course/course.repository"
import { UserRepository } from "../../../../infrastructure/user/user.repository"
import { VoucherRequestRepository } from "../../../../infrastructure/voucher_request/voucher-request.repository"
import { Repositories } from "../../../../utils/constants"
import { EmailJobProducer } from "../../../email/email-job.producer"

@EventsHandler(VoucherRequestRejectedEvent)
export class VoucherRequestRejectedHandler implements IEventHandler<VoucherRequestRejectedEvent> {
  private readonly logger = new Logger(VoucherRequestRejectedHandler.name)

  constructor(
    private readonly emailJobProducer: EmailJobProducer,
    private readonly userRepository: UserRepository,
    private readonly voucherRequestRepository: VoucherRequestRepository,
    @Inject(Repositories.COURSE)
    private readonly courseRepository: CourseRepository,
  ) {}

  handle(event: VoucherRequestRejectedEvent): void {
    this.logger.log(`Voucher request rejected: ${event.voucherRequestId}`)

    const self = this

    void Effect.runPromise(
      Effect.gen(this, function* (_) {
        const request = yield* _(
          self.voucherRequestRepository.findRequestById(event.voucherRequestId),
        )
        if (!request) {
          self.logger.warn(
            `Voucher request ${event.voucherRequestId} not found — skipping`,
          )
          return
        }

        const requestData = request.toPrimitives()

        const user = yield* _(
          self.userRepository.getById(requestData.studentId),
        )
        if (!user) {
          self.logger.warn(
            `User ${requestData.studentId} not found — skipping email`,
          )
          return
        }

        const course = yield* _(
          self.courseRepository.findById(requestData.courseId),
        )
        const courseTitle = course
          ? course.toPrimitives().title
          : "Cours inconnu"

        yield* _(
          self.emailJobProducer.enqueueVoucherRejectedEmail({
            courseTitle,
            email: user.toPrimitives().email,
            fullName: user.toPrimitives().fullName,
          }),
        )
      }),
    )
  }
}
