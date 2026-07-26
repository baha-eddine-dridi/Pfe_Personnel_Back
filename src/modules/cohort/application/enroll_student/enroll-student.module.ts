import { Module } from "@nestjs/common"
import { MongooseModule } from "@nestjs/mongoose"
import { Cohort, CohortSchema } from "database/mongodb/models/cohort"
import { Repositories, UseCases } from "src/utils/constants"

import { CohortRepository } from "../../../../infrastructure/cohort/cohort.repository"
import { EnrollmentModule } from "../../../../infrastructure/enrollment/enrollment.module"
import { EnrollStudentController } from "./enroll-student.controller"
import { EnrollStudentHandler } from "./enroll-student.handler"

@Module({
  controllers: [EnrollStudentController],
  imports: [
    MongooseModule.forFeature([{ name: Cohort.name, schema: CohortSchema }]),
    EnrollmentModule,
  ],
  providers: [
    CohortRepository,
    { provide: Repositories.COHORT, useExisting: CohortRepository },
    { provide: UseCases.ENROLL_STUDENT, useClass: EnrollStudentHandler },
  ],
})
export class EnrollStudentModule {}
