import { Inject } from "@nestjs/common"
import { CommandHandler, EventBus, ICommandHandler } from "@nestjs/cqrs"
import { Effect } from "effect"
import { Types } from "mongoose"
import { Repositories } from "src/utils/constants"

import { StudentAlreadyEnrolledError } from "../../../../domain/enrollment/errors/student-already-enrolled"
import { SubscriptionActivatedEvent } from "../../../../domain/subscription/events/subscription.events"
import { VoucherNotFoundError } from "../../../../domain/voucher/errors/voucher-not-found"
import { WaitlistEntry } from "../../../../domain/waitlist/waitlist-entry"
import type { CohortRepository } from "../../../../infrastructure/cohort/cohort.repository"
import type { EnrollmentRepository } from "../../../../infrastructure/enrollment/enrollment.repository"
import type { VoucherRepository } from "../../../../infrastructure/voucher/voucher.repository"
import type { WaitlistRepository } from "../../../../infrastructure/waitlist/waitlist.repository"
import { ResourceAccessForbiddenError } from "../../../../shared/domain/errors/resource-access-forbidden"
import { RedeemVoucherCommand } from "./redeem-voucher.command"

/**
 * Step 4 of the voucher flow.
 * Student submits their voucher code to redeem it.
 * - Finds the voucher → validates it's still pending
 * - Voucher contains studentId/courseId directly (no separate Subscription lookup)
 * - If an active/incoming cohort exists for the course: redeems voucher,
 *   emits SubscriptionActivatedEvent → triggers auto-enrollment
 * - If no cohort: redeems voucher and adds the student to the waitlist
 */
@CommandHandler(RedeemVoucherCommand)
export class RedeemVoucherHandler implements ICommandHandler<RedeemVoucherCommand> {
  constructor(
    @Inject(Repositories.VOUCHER)
    private readonly voucherRepository: VoucherRepository,
    @Inject(Repositories.COHORT)
    private readonly cohortRepository: CohortRepository,
    @Inject(Repositories.WAITLIST)
    private readonly waitlistRepository: WaitlistRepository,
    @Inject(Repositories.ENROLLMENT)
    private readonly enrollmentRepository: EnrollmentRepository,
    private readonly eventBus: EventBus,
  ) {}

  async execute(command: RedeemVoucherCommand) {
    const self = this

    return Effect.gen(function* (_) {
      // 1. Find voucher by code
      const voucher = yield* _(
        self.voucherRepository.findVoucherByCode(command.voucherCode),
      )
      if (!voucher) {
        return yield* _(
          Effect.fail(
            new VoucherNotFoundError({ voucherCode: command.voucherCode }),
          ),
        )
      }

      // 2. Verify the voucher belongs to this student
      const voucherData = voucher.toPrimitives()

      if (voucherData.studentId !== command.studentId) {
        return yield* _(
          Effect.fail(
            new ResourceAccessForbiddenError({
              resourceId: voucherData.id,
              userId: command.studentId,
            }),
          ),
        )
      }

      // 3. Check if student is already enrolled in an active cohort for this course
      const alreadyEnrolled = yield* _(
        self.enrollmentRepository.existsByStudentAndCourse(
          command.studentId,
          voucherData.courseId,
        ),
      )

      if (alreadyEnrolled) {
        return yield* _(
          Effect.fail(
            new StudentAlreadyEnrolledError({
              courseId: voucherData.courseId,
              studentId: command.studentId,
            }),
          ),
        )
      }

      // 4. Redeem the voucher (enforces not-already-redeemed rule)
      const redeemedVoucher = yield* _(voucher.redeem())
      yield* _(self.voucherRepository.save(redeemedVoucher))

      // 5. Check for an active cohort for this course
      const cohort = yield* _(
        self.cohortRepository.findActiveByCourseId(voucherData.courseId),
      )

      if (cohort) {
        // 6a. Active cohort exists — emit SubscriptionActivatedEvent to trigger auto-enrollment
        self.eventBus.publish(
          new SubscriptionActivatedEvent(
            voucherData.id,
            voucherData.studentId,
            cohort.id,
          ),
        )

        return {
          cohortId: cohort.id,
          status: "enrolled" as const,
          subscriptionId: voucherData.id,
        }
      } else {
        // 6b. No active cohort — add to waitlist
        const existing = yield* _(
          self.waitlistRepository.findPendingByStudentAndCourse(
            command.studentId,
            voucherData.courseId,
          ),
        )

        if (!existing) {
          const entry = yield* _(
            WaitlistEntry.create({
              courseId: voucherData.courseId,
              id: new Types.ObjectId().toString(),
              studentId: command.studentId,
            }),
          )
          yield* _(self.waitlistRepository.save(entry))
        }

        return {
          courseId: voucherData.courseId,
          status: "waitlisted" as const,
          subscriptionId: voucherData.id,
        }
      }
    })
  }
}
