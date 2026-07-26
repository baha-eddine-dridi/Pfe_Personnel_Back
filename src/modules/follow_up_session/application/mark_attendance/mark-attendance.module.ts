import { Module } from "@nestjs/common"
import { MongooseModule } from "@nestjs/mongoose"
import {
  AttendanceRecord,
  AttendanceRecordSchema,
} from "database/mongodb/models/attendance-record"
import {
  FollowUpSession,
  FollowUpSessionSchema,
} from "database/mongodb/models/follow-up-session"
import { Repositories, UseCases } from "src/utils/constants"

import { AttendanceRecordRepository } from "../../../../infrastructure/follow_up_session/attendance-record.repository"
import { FollowUpSessionRepository } from "../../../../infrastructure/follow_up_session/follow-up-session.repository"
import { MarkAttendanceController } from "./mark-attendance.controller"
import { MarkAttendanceHandler } from "./mark-attendance.handler"

@Module({
  controllers: [MarkAttendanceController],
  imports: [
    MongooseModule.forFeature([
      { name: FollowUpSession.name, schema: FollowUpSessionSchema },
      { name: AttendanceRecord.name, schema: AttendanceRecordSchema },
    ]),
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
    {
      provide: UseCases.MARK_FOLLOW_UP_ATTENDANCE,
      useClass: MarkAttendanceHandler,
    },
  ],
})
export class MarkAttendanceModule {}
