import { Inject, Logger } from "@nestjs/common"
import { EventsHandler, IEventHandler } from "@nestjs/cqrs"
import { Effect } from "effect"

import { Voucher } from "../../../../domain/voucher/voucher"
import { VoucherRequestApprovedEvent } from "../../../../domain/voucher_request/events/voucher-request-approved"
import type { CourseRepository } from "../../../../infrastructure/course/course.repository"
import { UserRepository } from "../../../../infrastructure/user/user.repository"
import { VoucherRepository } from "../../../../infrastructure/voucher/voucher.repository"
import { VoucherRequestRepository } from "../../../../infrastructure/voucher_request/voucher-request.repository"
import { Repositories } from "../../../../utils/constants"
import { EmailJobProducer } from "../../../email/email-job.producer"

/**
 * Step 3 of the voucher flow.
 * Listens for VoucherRequestApprovedEvent (published when admin approves a request).
 * Looks up the voucher request to get student and course details,
 * generates a Voucher, and emits VoucherGeneratedEvent
 * which triggers an email to the student with their voucher code.
 * The VoucherRepository persists both the voucher and subscription documents atomically.
 */
@EventsHandler(VoucherRequestApprovedEvent)
export class VoucherRequestApprovedHandler implements IEventHandler<VoucherRequestApprovedEvent> {
  private readonly logger = new Logger(VoucherRequestApprovedHandler.name)

  constructor(
    private readonly emailJobProducer: EmailJobProducer,
    private readonly userRepository: UserRepository,
    private readonly voucherRepository: VoucherRepository,
    private readonly voucherRequestRepository: VoucherRequestRepository,
    @Inject(Repositories.COURSE)
    private readonly courseRepository: CourseRepository,
  ) {}

  handle(event: VoucherRequestApprovedEvent): void {
    this.logger.log(`Voucher request approved: ${event.voucherRequestId}`)

    const self = this

    void Effect.runPromise(
      Effect.gen(function* (_) {
        // 1. Look up the voucher request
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

        // 2. Look up user for email
        const user = yield* _(
          self.userRepository.getById(requestData.studentId),
        )
        if (!user) {
          self.logger.warn(`User ${requestData.studentId} not found — skipping`)
          return
        }

        // 3. Look up course for title
        const course = yield* _(
          self.courseRepository.findById(requestData.courseId),
        )
        const courseTitle = course
          ? course.toPrimitives().title
          : "Cours inconnu"

        // 4. Generate voucher
        const voucher = yield* _(
          Voucher.generate({
            courseId: requestData.courseId,
            planId: requestData.planId,
            studentId: requestData.studentId,
            voucherRequestId: event.voucherRequestId,
          }),
        )

        // VoucherRepository persists both voucher + subscription documents
        yield* _(self.voucherRepository.save(voucher))

        const voucherData = voucher.toPrimitives()

        // 5. Send single consolidated email with course name + voucher code
        yield* _(
          self.emailJobProducer.enqueueVoucherApprovedEmail({
            courseTitle,
            email: user.toPrimitives().email,
            fullName: user.toPrimitives().fullName,
            voucherCode: voucherData.code,
          }),
        )

        self.logger.log(
          `Voucher ${voucherData.id} generated with code ${voucherData.code} for user ${requestData.studentId} course ${requestData.courseId}`,
        )
      }),
    ).catch((err) => {
      self.logger.error(`Failed to process voucher request approved: ${err}`)
    })
  }
}
