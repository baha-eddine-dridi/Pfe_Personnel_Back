import { Logger } from "@nestjs/common"
import { EventBus, EventsHandler, IEventHandler } from "@nestjs/cqrs"
import { InjectModel } from "@nestjs/mongoose"
import { Subscription } from "database/mongodb/models/subscription"
import { Effect } from "effect"
import { Model, Types } from "mongoose"

import { CohortCreatedEvent } from "../../../../domain/cohort/events/cohort.events"
import { SubscriptionActivatedEvent } from "../../../../domain/subscription/events/subscription.events"
import { WaitlistRepository } from "../../../../infrastructure/waitlist/waitlist.repository"

/**
 * Step 6 of the voucher flow.
 * Listens for CohortCreatedEvent (published when admin creates a cohort).
 * Fetches all pending waitlist entries for the course, finds their
 * subscriptions, emits SubscriptionActivatedEvent (→ auto-enroll),
 * and marks waitlist entries as fulfilled.
 */
@EventsHandler(CohortCreatedEvent)
export class CohortCreatedHandler implements IEventHandler<CohortCreatedEvent> {
  private readonly logger = new Logger(CohortCreatedHandler.name)

  constructor(
    private readonly waitlistRepository: WaitlistRepository,
    @InjectModel(Subscription.name)
    private readonly subscriptionModel: Model<Subscription>,
    private readonly eventBus: EventBus,
  ) {}

  handle(event: CohortCreatedEvent): void {
    this.logger.log(
      `Cohort created: ${event.cohortId} for course ${event.courseId}`,
    )

    const self = this

    void Effect.runPromise(
      Effect.gen(function* (_) {
        // 1. Fetch all pending waitlist entries for this course
        const entries = yield* _(
          self.waitlistRepository.findAllPendingByCourse(event.courseId),
        )

        if (entries.length === 0) {
          self.logger.log(
            `No pending waitlist entries for course ${event.courseId}`,
          )
          return
        }

        self.logger.log(
          `Processing ${entries.length} waitlist entries for course ${event.courseId}`,
        )

        for (const entry of entries) {
          const entryData = entry.toPrimitives()

          // 2. Find the subscription for this student + course (Subscription is a read-only projection, not an aggregate)
          const subscriptionDoc = yield* _(
            Effect.promise(() =>
              self.subscriptionModel
                .findOne({
                  course: new Types.ObjectId(event.courseId),
                  student: new Types.ObjectId(entryData.studentId),
                } as any)
                .lean()
                .exec(),
            ),
          )

          if (subscriptionDoc) {
            // 3. Emit SubscriptionActivatedEvent to trigger auto-enroll + email
            self.eventBus.publish(
              new SubscriptionActivatedEvent(
                subscriptionDoc._id.toString(),
                entryData.studentId,
                event.cohortId,
              ),
            )

            self.logger.log(
              `Subscription ${subscriptionDoc._id.toString()} activated for student ${entryData.studentId} → cohort ${event.cohortId}`,
            )
          } else {
            self.logger.warn(
              `No subscription found for student ${entryData.studentId} course ${event.courseId} — skipping`,
            )
          }

          // 4. Fulfill the waitlist entry
          const fulfilled = yield* _(entry.fulfill(event.cohortId))
          yield* _(self.waitlistRepository.save(fulfilled))
        }

        self.logger.log(
          `Completed processing ${entries.length} waitlist entries for course ${event.courseId}`,
        )
      }),
    ).catch((err) => {
      self.logger.error(`Failed to process cohort created event: ${err}`)
    })
  }
}
