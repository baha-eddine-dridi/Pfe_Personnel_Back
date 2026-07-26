import { Inject, Logger } from "@nestjs/common"
import { EventBus, EventsHandler, IEventHandler } from "@nestjs/cqrs"
import { Effect } from "effect"
import { Repositories } from "src/utils/constants"

import { BankTransferRejectedEvent } from "../../../../domain/bank_transfer/events/bank-transfer-rejected.event"
import { EnrollmentRejectedEvent } from "../../../../domain/enrollment/events/enrollment-rejected.event"
import type { BankTransferRepository } from "../../../../infrastructure/bank_transfer/bank-transfer.repository"
import type { CourseRepository } from "../../../../infrastructure/course/course.repository"
import type { UserRepository } from "../../../../infrastructure/user/user.repository"
import { EmailJobProducer } from "../../../email/email-job.producer"

@EventsHandler(BankTransferRejectedEvent)
export class BankTransferRejectedHandler implements IEventHandler<BankTransferRejectedEvent> {
  private readonly logger = new Logger(BankTransferRejectedHandler.name)

  constructor(
    @Inject(Repositories.BANK_TRANSFER)
    private readonly bankTransferRepository: BankTransferRepository,
    @Inject(Repositories.USER)
    private readonly userRepository: UserRepository,
    @Inject(Repositories.COURSE)
    private readonly courseRepository: CourseRepository,
    private readonly emailJobProducer: EmailJobProducer,
    private readonly eventBus: EventBus,
  ) {}

  handle(event: BankTransferRejectedEvent): void {
    this.logger.log(`Bank transfer rejected: ${event.bankTransferId}`)

    void Effect.runPromise(
      Effect.gen(this, function* (_) {
        const bankTransfer = yield* _(
          this.bankTransferRepository.findById(event.bankTransferId),
        )

        if (!bankTransfer) {
          this.logger.warn(
            `Bank transfer ${event.bankTransferId} not found — skipping rejection event`,
          )
          return
        }

        const primitives = bankTransfer.toPrimitives()

        this.eventBus.publish(
          new EnrollmentRejectedEvent(
            primitives.studentId,
            primitives.courseId,
            primitives.id,
            "bank_transfer_rejected",
          ),
        )

        this.logger.log(
          `Enrollment rejected: student ${primitives.studentId} denied access to course ${primitives.courseId}`,
        )

        // Send rejection email
        const user = yield* _(this.userRepository.getById(primitives.studentId))
        if (!user) {
          this.logger.warn(
            `User ${primitives.studentId} not found — skipping rejection email`,
          )
          return
        }

        const course = yield* _(
          this.courseRepository.findById(primitives.courseId),
        )
        const courseTitle = course
          ? course.toPrimitives().title
          : "Cours inconnu"

        yield* _(
          this.emailJobProducer.enqueueBankTransferRejectedEmail({
            courseTitle,
            email: user.toPrimitives().email,
            fullName: user.toPrimitives().fullName,
          }),
        )

        this.logger.log(
          `Bank transfer rejection email queued for: ${user.toPrimitives().email}`,
        )
      }),
    )
  }
}
