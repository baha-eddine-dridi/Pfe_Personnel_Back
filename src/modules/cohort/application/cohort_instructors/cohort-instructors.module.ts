import { Module } from "@nestjs/common"
import { MongooseModule } from "@nestjs/mongoose"
import { Cohort, CohortSchema } from "database/mongodb/models/cohort"
import {
  CohortInstructor,
  CohortInstructorSchema,
} from "database/mongodb/models/cohort-instructor"
import { User, UserSchema } from "database/mongodb/models/user"
import { Repositories, UseCases } from "src/utils/constants"

import { CohortRepository } from "../../../../infrastructure/cohort/cohort.repository"
import { CohortInstructorRepository } from "../../../../infrastructure/cohort/cohort-instructor.repository"
import { AddCohortInstructorHandler } from "./add-cohort-instructor.handler"
import { CohortInstructorsController } from "./cohort-instructors.controller"
import { GetCohortInstructorsHandler } from "./get-cohort-instructors.handler"
import { RemoveCohortInstructorHandler } from "./remove-cohort-instructor.handler"

@Module({
  controllers: [CohortInstructorsController],
  imports: [
    MongooseModule.forFeature([
      { name: Cohort.name, schema: CohortSchema },
      { name: CohortInstructor.name, schema: CohortInstructorSchema },
      { name: User.name, schema: UserSchema },
    ]),
  ],
  providers: [
    CohortRepository,
    CohortInstructorRepository,
    { provide: Repositories.COHORT, useExisting: CohortRepository },
    {
      provide: Repositories.COHORT_INSTRUCTOR,
      useExisting: CohortInstructorRepository,
    },
    {
      provide: UseCases.ADD_COHORT_INSTRUCTOR,
      useClass: AddCohortInstructorHandler,
    },
    {
      provide: UseCases.REMOVE_COHORT_INSTRUCTOR,
      useClass: RemoveCohortInstructorHandler,
    },
    GetCohortInstructorsHandler,
  ],
})
export class CohortInstructorsModule {}
