import { Module } from "@nestjs/common"
import { MongooseModule } from "@nestjs/mongoose"
import { Cohort, CohortSchema } from "database/mongodb/models/cohort"
import {
  Enrollment,
  EnrollmentSchema,
} from "database/mongodb/models/enrollment"

import { GetAllCohortsHandler } from "./get-all-cohorts.handler"
import { GetCohortByIdHandler } from "./get-cohort-by-id.handler"
import { GetCohortEnrollmentsHandler } from "./get-cohort-enrollments.handler"
import { GetCohortsController } from "./get-cohorts.controller"

@Module({
  controllers: [GetCohortsController],
  imports: [
    MongooseModule.forFeature([
      { name: Cohort.name, schema: CohortSchema },
      { name: Enrollment.name, schema: EnrollmentSchema },
    ]),
  ],
  providers: [
    GetAllCohortsHandler,
    GetCohortByIdHandler,
    GetCohortEnrollmentsHandler,
  ],
})
export class GetCohortsModule {}
