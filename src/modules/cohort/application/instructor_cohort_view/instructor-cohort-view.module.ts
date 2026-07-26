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
import { User, UserSchema } from "database/mongodb/models/user"

import { GetAffectedCohortInstructorHandler } from "./get-affected-cohort-instructor.handler"
import { InstructorCohortViewController } from "./instructor-cohort-view.controller"
import { ListAffectedCohortEnrollmentsHandler } from "./list-affected-cohort-enrollments.handler"
import { ListAffectedCohortInstructorsHandler } from "./list-affected-cohort-instructors.handler"
import { ListAffectedCohortsHandler } from "./list-affected-cohorts.handler"

@Module({
  controllers: [InstructorCohortViewController],
  imports: [
    MongooseModule.forFeature([
      { name: CohortInstructor.name, schema: CohortInstructorSchema },
      { name: Enrollment.name, schema: EnrollmentSchema },
      { name: User.name, schema: UserSchema },
    ]),
  ],
  providers: [
    ListAffectedCohortsHandler,
    ListAffectedCohortEnrollmentsHandler,
    ListAffectedCohortInstructorsHandler,
    GetAffectedCohortInstructorHandler,
  ],
})
export class InstructorCohortViewModule {}
