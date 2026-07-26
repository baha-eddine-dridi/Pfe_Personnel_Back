import { Module } from "@nestjs/common"
import { MongooseModule } from "@nestjs/mongoose"
import { Cohort, CohortSchema } from "database/mongodb/models/cohort"
import {
  CohortInstructor,
  CohortInstructorSchema,
} from "database/mongodb/models/cohort-instructor"
import {
  Subscription,
  SubscriptionSchema,
} from "database/mongodb/models/subscription"
import { User, UserSchema } from "database/mongodb/models/user"
import { Repositories } from "src/utils/constants"

import { CohortInstructorsModule } from "../../modules/cohort/application/cohort_instructors/cohort-instructors.module"
import { CreateCohortModule } from "../../modules/cohort/application/create_cohort/create-cohort.module"
import { DeleteCohortModule } from "../../modules/cohort/application/delete_cohort/delete-cohort.module"
import { EndCohortModule } from "../../modules/cohort/application/end_cohort/end-cohort.module"
import { EnrollStudentModule } from "../../modules/cohort/application/enroll_student/enroll-student.module"
import { CohortCreatedHandler } from "../../modules/cohort/application/events/cohort-created.handler"
import { StudentEnrolledHandler } from "../../modules/cohort/application/events/enrollment-created.handler"
import { ExpelStudentModule } from "../../modules/cohort/application/expel_student/expel-student.module"
import { GetCohortsModule } from "../../modules/cohort/application/get_cohorts/get-cohorts.module"
import { InstructorCohortViewModule } from "../../modules/cohort/application/instructor_cohort_view/instructor-cohort-view.module"
import { StudentCohortViewModule } from "../../modules/cohort/application/student_cohort_view/student-cohort-view.module"
import { UpdateCohortModule } from "../../modules/cohort/application/update_cohort/update-cohort.module"
import { EmailModule } from "../../modules/email/email.module"
import { UserModule } from "../user/user.module"
import { WaitlistModule } from "../waitlist/waitlist.module"
import { CohortRepository } from "./cohort.repository"
import { CohortInstructorRepository } from "./cohort-instructor.repository"

@Module({
  exports: [
    CohortRepository,
    CohortInstructorRepository,
    { provide: Repositories.COHORT, useExisting: CohortRepository },
    {
      provide: Repositories.COHORT_INSTRUCTOR,
      useExisting: CohortInstructorRepository,
    },
  ],
  imports: [
    MongooseModule.forFeature([
      { name: Cohort.name, schema: CohortSchema },
      { name: CohortInstructor.name, schema: CohortInstructorSchema },
      { name: Subscription.name, schema: SubscriptionSchema },
      { name: User.name, schema: UserSchema },
    ]),
    EmailModule,
    UserModule,
    WaitlistModule,
    CreateCohortModule,
    UpdateCohortModule,
    EndCohortModule,
    DeleteCohortModule,
    EnrollStudentModule,
    ExpelStudentModule,
    GetCohortsModule,
    CohortInstructorsModule,
    StudentCohortViewModule,
    InstructorCohortViewModule,
  ],
  providers: [
    CohortRepository,
    CohortInstructorRepository,
    { provide: Repositories.COHORT, useExisting: CohortRepository },
    {
      provide: Repositories.COHORT_INSTRUCTOR,
      useExisting: CohortInstructorRepository,
    },
    StudentEnrolledHandler,
    CohortCreatedHandler,
  ],
})
export class CohortModule {}
