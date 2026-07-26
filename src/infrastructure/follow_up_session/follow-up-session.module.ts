import { Module } from "@nestjs/common"
import { MongooseModule } from "@nestjs/mongoose"
import {
  AttendanceRecord,
  AttendanceRecordSchema,
} from "database/mongodb/models/attendance-record"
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
import { Repositories, Services } from "src/utils/constants"

import { EmailModule } from "../../modules/email/email.module"
import { EmailJobProducer } from "../../modules/email/email-job.producer"
import { CancelFollowUpModule } from "../../modules/follow_up_session/application/cancel_follow_up/cancel-follow-up.module"
import {
  CalendarInstructorAssignedHandler,
  CalendarInstructorRemovedHandler,
  CalendarStudentEnrolledHandler,
  CalendarStudentRemovedHandler,
} from "../../modules/follow_up_session/application/events/calendar-attendee-sync.handler"
import { FollowUpSessionCancelledHandler } from "../../modules/follow_up_session/application/events/follow-up-session-cancelled.handler"
import { FollowUpSessionRescheduledHandler } from "../../modules/follow_up_session/application/events/follow-up-session-rescheduled.handler"
import { FollowUpSessionScheduledHandler } from "../../modules/follow_up_session/application/events/follow-up-session-scheduled.handler"
import { GetFollowUpsModule } from "../../modules/follow_up_session/application/get_follow_ups/get-follow-ups.module"
import { JoinFollowUpModule } from "../../modules/follow_up_session/application/join_follow_up/join-follow-up.module"
import { MakeReplayAvailableModule } from "../../modules/follow_up_session/application/make_replay_available/make-replay-available.module"
import { MarkAttendanceModule } from "../../modules/follow_up_session/application/mark_attendance/mark-attendance.module"
import { RescheduleFollowUpModule } from "../../modules/follow_up_session/application/reschedule_follow_up/reschedule-follow-up.module"
import { ScheduleFollowUpModule } from "../../modules/follow_up_session/application/schedule_follow_up/schedule-follow-up.module"
import { UpdateFollowUpModule } from "../../modules/follow_up_session/application/update_follow_up/update-follow-up.module"
import { AttendanceRecordRepository } from "./attendance-record.repository"
import { FollowUpSessionRepository } from "./follow-up-session.repository"

@Module({
  exports: [
    FollowUpSessionRepository,
    AttendanceRecordRepository,
    {
      provide: Repositories.FOLLOW_UP_SESSION,
      useExisting: FollowUpSessionRepository,
    },
    {
      provide: Repositories.ATTENDANCE_RECORD,
      useExisting: AttendanceRecordRepository,
    },
  ],
  imports: [
    MongooseModule.forFeature([
      { name: FollowUpSession.name, schema: FollowUpSessionSchema },
      { name: AttendanceRecord.name, schema: AttendanceRecordSchema },
      { name: Enrollment.name, schema: EnrollmentSchema },
      { name: CohortInstructor.name, schema: CohortInstructorSchema },
      { name: User.name, schema: UserSchema },
    ]),
    EmailModule,
    ScheduleFollowUpModule,
    UpdateFollowUpModule,
    RescheduleFollowUpModule,
    CancelFollowUpModule,
    MakeReplayAvailableModule,
    GetFollowUpsModule,
    JoinFollowUpModule,
    MarkAttendanceModule,
  ],
  providers: [
    FollowUpSessionRepository,
    AttendanceRecordRepository,
    {
      provide: Repositories.FOLLOW_UP_SESSION,
      useExisting: FollowUpSessionRepository,
    },
    {
      provide: Repositories.ATTENDANCE_RECORD,
      useExisting: AttendanceRecordRepository,
    },
    { provide: Services.EMAIL_JOB_PRODUCER, useExisting: EmailJobProducer },
    FollowUpSessionScheduledHandler,
    FollowUpSessionCancelledHandler,
    FollowUpSessionRescheduledHandler,
    CalendarStudentEnrolledHandler,
    CalendarStudentRemovedHandler,
    CalendarInstructorAssignedHandler,
    CalendarInstructorRemovedHandler,
  ],
})
export class FollowUpSessionModule {}
