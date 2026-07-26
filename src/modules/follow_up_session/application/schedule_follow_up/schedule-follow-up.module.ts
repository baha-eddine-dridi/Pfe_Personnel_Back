import { Module } from "@nestjs/common"
import { MongooseModule } from "@nestjs/mongoose"
import {
  CohortInstructor,
  CohortInstructorSchema,
} from "database/mongodb/models/cohort-instructor"
import {
  Enrollment,
  EnrollmentSchema,
} from "database/mongodb/models/enrollment"
import {
  FollowUpSession,
  FollowUpSessionSchema,
} from "database/mongodb/models/follow-up-session"
import { User, UserSchema } from "database/mongodb/models/user"
import { Repositories, UseCases } from "src/utils/constants"

import { FollowUpSessionRepository } from "../../../../infrastructure/follow_up_session/follow-up-session.repository"
import { ScheduleFollowUpController } from "./schedule-follow-up.controller"
import { ScheduleFollowUpHandler } from "./schedule-follow-up.handler"

@Module({
  controllers: [ScheduleFollowUpController],
  imports: [
    MongooseModule.forFeature([
      { name: FollowUpSession.name, schema: FollowUpSessionSchema },
      { name: Enrollment.name, schema: EnrollmentSchema },
      { name: CohortInstructor.name, schema: CohortInstructorSchema },
      { name: User.name, schema: UserSchema },
    ]),
  ],
  providers: [
    FollowUpSessionRepository,
    {
      provide: Repositories.FOLLOW_UP_SESSION,
      useExisting: FollowUpSessionRepository,
    },
    { provide: UseCases.SCHEDULE_FOLLOW_UP, useClass: ScheduleFollowUpHandler },
  ],
})
export class ScheduleFollowUpModule {}
