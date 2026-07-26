import { Module } from "@nestjs/common"
import { MongooseModule } from "@nestjs/mongoose"
import { Cohort, CohortSchema } from "database/mongodb/models/cohort"
import { Repositories, UseCases } from "src/utils/constants"

import { CohortRepository } from "../../../../infrastructure/cohort/cohort.repository"
import { EndCohortController } from "./end-cohort.controller"
import { EndCohortHandler } from "./end-cohort.handler"

@Module({
  controllers: [EndCohortController],
  imports: [
    MongooseModule.forFeature([{ name: Cohort.name, schema: CohortSchema }]),
  ],
  providers: [
    CohortRepository,
    { provide: Repositories.COHORT, useExisting: CohortRepository },
    { provide: UseCases.END_COHORT, useClass: EndCohortHandler },
  ],
})
export class EndCohortModule {}
