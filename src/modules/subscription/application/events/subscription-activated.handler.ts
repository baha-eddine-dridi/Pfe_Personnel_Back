import { Logger } from "@nestjs/common"
import { EventsHandler, IEventHandler } from "@nestjs/cqrs"
import { InjectModel } from "@nestjs/mongoose"
import { Effect } from "effect"
import { Model, Types } from "mongoose"

import { Cohort as CohortDocument } from "../../../../../database/mongodb/models/cohort"
import { Course as CourseDocument } from "../../../../../database/mongodb/models/course"
import { SubscriptionActivatedEvent } from "../../../../domain/subscription/events/subscription.events"
import { SubscriptionJobProducer } from "../../../../infrastructure/subscription/jobs/subscription-job.producer"
import { UserRepository } from "../../../../infrastructure/user/user.repository"
import { EmailJobProducer } from "../../../email/email-job.producer"

/**
 * When a subscription is activated (payment approved), we:
 * 1. Send an activation notification email (via email queue)
 * 2. Auto-enroll the student in the cohort (via subscription queue)
 */
@EventsHandler(SubscriptionActivatedEvent)
export class SubscriptionActivatedHandler implements IEventHandler<SubscriptionActivatedEvent> {
  private readonly logger = new Logger(SubscriptionActivatedHandler.name)

  constructor(
    private readonly emailJobProducer: EmailJobProducer,
    private readonly subscriptionJobProducer: SubscriptionJobProducer,
    private readonly userRepository: UserRepository,
    @InjectModel(CohortDocument.name)
    private readonly cohortModel: Model<CohortDocument>,
    @InjectModel(CourseDocument.name)
    private readonly courseModel: Model<CourseDocument>,
  ) {}

  handle(event: SubscriptionActivatedEvent): void {
    this.logger.log(
      `Subscription activated: user ${event.userId} for cohort ${event.cohortId} (subscription ${event.subscriptionId})`,
    )

    // 1. Send activation notification email
    void (async () => {
      try {
        // Resolve course title from cohort → course
        let courseTitle = "votre cours"
        try {
          const cohort = await this.cohortModel
            .findById(new Types.ObjectId(event.cohortId))
            .exec()
          if (cohort) {
            const courseRef = cohort.course as unknown as Types.ObjectId
            this.logger.log(
              `Cohort ${event.cohortId} found, course ref: ${courseRef}`,
            )
            const course = await this.courseModel.findById(courseRef).exec()
            if (course?.title) {
              courseTitle = course.title
            } else {
              this.logger.warn(
                `Course not found or has no title for ref ${courseRef}`,
              )
            }
          } else {
            this.logger.warn(`Cohort ${event.cohortId} not found`)
          }
        } catch (lookupErr) {
          this.logger.warn(
            `Failed to resolve course title for cohort ${event.cohortId}`,
            lookupErr,
          )
        }

        await Effect.runPromise(
          Effect.gen(this, function* (_) {
            const user = yield* _(this.userRepository.getById(event.userId))
            if (!user) {
              this.logger.warn(
                `User ${event.userId} not found — skipping email`,
              )
              return
            }

            yield* _(
              this.emailJobProducer.enqueueSubscriptionActivatedEmail({
                cohortId: event.cohortId,
                courseTitle,
                email: user.toPrimitives().email,
                fullName: user.toPrimitives().fullName,
                subscriptionId: event.subscriptionId,
              }),
            )
          }),
        )
      } catch (e) {
        this.logger.error(
          `Failed to send activation email for user ${event.userId}`,
          e,
        )
      }
    })()

    // 2. Auto-enroll student in the cohort
    void Effect.runPromise(
      this.subscriptionJobProducer.enqueueAutoEnrollStudent({
        cohortId: event.cohortId,
        subscriptionId: event.subscriptionId,
        userId: event.userId,
      }),
    )
  }
}
