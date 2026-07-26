import { Module } from "@nestjs/common"
import { MongooseModule } from "@nestjs/mongoose"
import { Cohort, CohortSchema } from "database/mongodb/models/cohort"
import { Repositories, UseCases } from "src/utils/constants"

import { CohortRepository } from "../../../../infrastructure/cohort/cohort.repository"
import { CreateCohortController } from "./create-cohort.controller"
import { CreateCohortHandler } from "./create-cohort.handler"

@Module({
  controllers: [CreateCohortController],
  imports: [
    MongooseModule.forFeature([{ name: Cohort.name, schema: CohortSchema }]),
  ],
  providers: [
    CohortRepository,
    { provide: Repositories.COHORT, useExisting: CohortRepository },
    { provide: UseCases.CREATE_COHORT, useClass: CreateCohortHandler },
  ],
})
export class CreateCohortModule {}
