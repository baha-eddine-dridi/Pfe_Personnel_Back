import { Module } from "@nestjs/common"
import { CqrsModule } from "@nestjs/cqrs"
import { MongooseModule } from "@nestjs/mongoose"
import { Cohort, CohortSchema } from "database/mongodb/models/cohort"
import {
  Enrollment,
  EnrollmentSchema,
} from "database/mongodb/models/enrollment"
import { Repositories } from "src/utils/constants"

import { EnrollmentRepository } from "./enrollment.repository"

@Module({
  exports: [
    EnrollmentRepository,
    { provide: Repositories.ENROLLMENT, useExisting: EnrollmentRepository },
  ],
  imports: [
    CqrsModule,
    MongooseModule.forFeature([
      { name: Enrollment.name, schema: EnrollmentSchema },
      { name: Cohort.name, schema: CohortSchema },
    ]),
  ],
  providers: [
    EnrollmentRepository,
    { provide: Repositories.ENROLLMENT, useExisting: EnrollmentRepository },
  ],
})
export class EnrollmentModule {}
