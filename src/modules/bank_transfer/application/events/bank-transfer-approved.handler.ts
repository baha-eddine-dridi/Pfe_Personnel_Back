import { Inject, Logger } from "@nestjs/common"
import { EventBus, EventsHandler, IEventHandler } from "@nestjs/cqrs"
import { Effect } from "effect"
import { Types } from "mongoose"
import { Repositories } from "src/utils/constants"

import { BankTransferApprovedEvent } from "../../../../domain/bank_transfer/events/bank-transfer-approved.event"
import { SubscriptionActivatedEvent } from "../../../../domain/subscription/events/subscription.events"
import { WaitlistEntry } from "../../../../domain/waitlist/waitlist-entry"
import type { BankTransferRepository } from "../../../../infrastructure/bank_transfer/bank-transfer.repository"
import type { CohortRepository } from "../../../../infrastructure/cohort/cohort.repository"
import type { CourseRepository } from "../../../../infrastructure/course/course.repository"
import type { UserRepository } from "../../../../infrastructure/user/user.repository"
import type { WaitlistRepository } from "../../../../infrastructure/waitlist/waitlist.repository"
import { EmailJobProducer } from "../../../email/email-job.producer"

@EventsHandler(BankTransferApprovedEvent)
export class BankTransferApprovedHandler implements IEventHandler<BankTransferApprovedEvent> {
  private readonly logger = new Logger(BankTransferApprovedHandler.name)

  constructor(
    @Inject(Repositories.BANK_TRANSFER)
    private readonly bankTransferRepository: BankTransferRepository,
    @Inject(Repositories.COHORT)
    private readonly cohortRepository: CohortRepository,
    @Inject(Repositories.WAITLIST)
    private readonly waitlistRepository: WaitlistRepository,
    @Inject(Repositories.USER)
    private readonly userRepository: UserRepository,
    @Inject(Repositories.COURSE)
    private readonly courseRepository: CourseRepository,
    private readonly emailJobProducer: EmailJobProducer,
    private readonly eventBus: EventBus,
  ) {}

  handle(event: BankTransferApprovedEvent): void {
    this.logger.log(`Bank transfer approved: ${event.bankTransferId}`)

    void Effect.runPromise(
      Effect.gen(this, function* (_) {
        const bankTransfer = yield* _(
          this.bankTransferRepository.findById(event.bankTransferId),
        )

        if (!bankTransfer) {
          this.logger.warn(
            `Bank transfer ${event.bankTransferId} not found — skipping enrollment activation`,
          )
          return
        }

        const primitives = bankTransfer.toPrimitives()
        const { courseId, id: subscriptionId, studentId } = primitives

        // Check for an active cohort for this course
        const cohort = yield* _(
          this.cohortRepository.findActiveByCourseId(courseId),
        )

        if (cohort) {
          // Active cohort exists — enroll student
          this.eventBus.publish(
            new SubscriptionActivatedEvent(
              subscriptionId,
              studentId,
              cohort.id,
            ),
          )
          this.logger.log(
            `Enrollment activation triggered: student ${studentId} → cohort ${cohort.id}`,
          )
        } else {
          // No active cohort — add student to waitlist
          const existing = yield* _(
            this.waitlistRepository.findPendingByStudentAndCourse(
              studentId,
              courseId,
            ),
          )

          if (!existing) {
            const entry = yield* _(
              WaitlistEntry.create({
                courseId,
                id: new Types.ObjectId().toString(),
                studentId,
              }),
            )
            yield* _(this.waitlistRepository.save(entry))

            this.logger.log(
              `Student ${studentId} added to waitlist for course ${courseId}`,
            )
          } else {
            this.logger.log(
              `Student ${studentId} already on waitlist for course ${courseId}`,
            )
          }
        }

        // Send approval email
        const user = yield* _(this.userRepository.getById(studentId))
        if (user) {
          const course = yield* _(this.courseRepository.findById(courseId))
          const courseTitle = course
            ? course.toPrimitives().title
            : "Cours inconnu"

          yield* _(
            this.emailJobProducer.enqueueBankTransferApprovedEmail({
              courseTitle,
              email: user.toPrimitives().email,
              fullName: user.toPrimitives().fullName,
            }),
          )

          this.logger.log(
            `Bank transfer approval email queued for: ${user.toPrimitives().email}`,
          )
        }
      }),
    )
  }
}
