import { Module } from "@nestjs/common"
import { CqrsModule } from "@nestjs/cqrs"
import { MongooseModule } from "@nestjs/mongoose"
import {
  BankTransfer,
  BankTransferSchema,
} from "database/mongodb/models/bank-transfer"
import { Course, CourseSchema } from "database/mongodb/models/course"
import {
  Enrollment,
  EnrollmentSchema,
} from "database/mongodb/models/enrollment"
import { User, UserSchema } from "database/mongodb/models/user"
import {
  VoucherRequest,
  VoucherRequestSchema,
} from "database/mongodb/models/voucher-request"

import { AdminDashboardStatsController } from "./get-dashboard-stats.controller"
import { GetDashboardStatsHandler } from "./get-dashboard-stats.handler"

@Module({
  controllers: [AdminDashboardStatsController],
  imports: [
    CqrsModule,
    MongooseModule.forFeature([
      { name: User.name, schema: UserSchema },
      { name: Enrollment.name, schema: EnrollmentSchema },
      { name: VoucherRequest.name, schema: VoucherRequestSchema },
      { name: BankTransfer.name, schema: BankTransferSchema },
      { name: Course.name, schema: CourseSchema },
    ]),
  ],
  providers: [GetDashboardStatsHandler],
})
export class GetDashboardStatsModule {}
