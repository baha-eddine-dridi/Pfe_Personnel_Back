import { Module } from "@nestjs/common"
import { MongooseModule } from "@nestjs/mongoose"
import { Cohort, CohortSchema } from "database/mongodb/models/cohort"
import { Repositories, UseCases } from "src/utils/constants"

import { CohortRepository } from "../../../../infrastructure/cohort/cohort.repository"
import { DeleteCohortController } from "./delete-cohort.controller"
import { DeleteCohortHandler } from "./delete-cohort.handler"

@Module({
  controllers: [DeleteCohortController],
  imports: [
    MongooseModule.forFeature([{ name: Cohort.name, schema: CohortSchema }]),
  ],
  providers: [
    CohortRepository,
    { provide: Repositories.COHORT, useExisting: CohortRepository },
    { provide: UseCases.DELETE_COHORT, useClass: DeleteCohortHandler },
  ],
})
export class DeleteCohortModule {}
