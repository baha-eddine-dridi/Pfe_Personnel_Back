import { Module } from "@nestjs/common"
import { MongooseModule } from "@nestjs/mongoose"
import { Cohort, CohortSchema } from "database/mongodb/models/cohort"
import {
  CohortInstructor,
  CohortInstructorSchema,
} from "database/mongodb/models/cohort-instructor"
import {
  Enrollment,
  EnrollmentSchema,
} from "database/mongodb/models/enrollment"
import { User, UserSchema } from "database/mongodb/models/user"

import { GetJoinedCohortHandler } from "./get-joined-cohort.handler"
import { GetJoinedCohortInstructorHandler } from "./get-joined-cohort-instructor.handler"
import { ListJoinedCohortEnrollmentsHandler } from "./list-joined-cohort-enrollments.handler"
import { ListJoinedCohortInstructorsHandler } from "./list-joined-cohort-instructors.handler"
import { ListJoinedCohortsHandler } from "./list-joined-cohorts.handler"
import { StudentCohortViewController } from "./student-cohort-view.controller"

@Module({
  controllers: [StudentCohortViewController],
  imports: [
    MongooseModule.forFeature([
      { name: Cohort.name, schema: CohortSchema },
      { name: CohortInstructor.name, schema: CohortInstructorSchema },
      { name: Enrollment.name, schema: EnrollmentSchema },
      { name: User.name, schema: UserSchema },
    ]),
  ],
  providers: [
    ListJoinedCohortsHandler,
    GetJoinedCohortHandler,
    ListJoinedCohortEnrollmentsHandler,
    ListJoinedCohortInstructorsHandler,
    GetJoinedCohortInstructorHandler,
  ],
})
export class StudentCohortViewModule {}
