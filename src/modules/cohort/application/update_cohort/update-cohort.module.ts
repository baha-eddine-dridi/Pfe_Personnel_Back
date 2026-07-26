import { Module } from "@nestjs/common"
import { MongooseModule } from "@nestjs/mongoose"
import { Cohort, CohortSchema } from "database/mongodb/models/cohort"
import { Repositories, UseCases } from "src/utils/constants"

import { CohortRepository } from "../../../../infrastructure/cohort/cohort.repository"
import { UpdateCohortController } from "./update-cohort.controller"
import { UpdateCohortHandler } from "./update-cohort.handler"

@Module({
  controllers: [UpdateCohortController],
  imports: [
    MongooseModule.forFeature([{ name: Cohort.name, schema: CohortSchema }]),
  ],
  providers: [
    CohortRepository,
    { provide: Repositories.COHORT, useExisting: CohortRepository },
    { provide: UseCases.UPDATE_COHORT, useClass: UpdateCohortHandler },
  ],
})
export class UpdateCohortModule {}
