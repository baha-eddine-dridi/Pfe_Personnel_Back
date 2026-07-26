import { Module } from "@nestjs/common"
import { MongooseModule } from "@nestjs/mongoose"
import { Cohort, CohortSchema } from "database/mongodb/models/cohort"
import {
  Enrollment,
  EnrollmentSchema,
} from "database/mongodb/models/enrollment"
import {
  Subscription,
  SubscriptionSchema,
} from "database/mongodb/models/subscription"
import {
  VoucherRequest,
  VoucherRequestSchema,
} from "database/mongodb/models/voucher-request"
import { Repositories, UseCases } from "src/utils/constants"

import { CohortRepository } from "../../../../infrastructure/cohort/cohort.repository"
import { EnrollmentModule } from "../../../../infrastructure/enrollment/enrollment.module"
import { ExpelStudentController } from "./expel-student.controller"
import { ExpelStudentHandler } from "./expel-student.handler"

@Module({
  controllers: [ExpelStudentController],
  imports: [
    MongooseModule.forFeature([
      { name: Cohort.name, schema: CohortSchema },
      { name: Enrollment.name, schema: EnrollmentSchema },
      { name: Subscription.name, schema: SubscriptionSchema },
      { name: VoucherRequest.name, schema: VoucherRequestSchema },
    ]),
    EnrollmentModule,
  ],
  providers: [
    CohortRepository,
    { provide: Repositories.COHORT, useExisting: CohortRepository },
    { provide: UseCases.EXPEL_STUDENT, useClass: ExpelStudentHandler },
  ],
})
export class ExpelStudentModule {}
