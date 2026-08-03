import { Module } from "@nestjs/common"
import { MongooseModule } from "@nestjs/mongoose"

import {
  WellbeingAssessment,
  WellbeingAssessmentSchema,
} from "../../../database/mongodb/models/wellbeing-assessment"
import { GamificationModule } from "../gamification/gamification.module"
import { WellbeingController } from "./wellbeing.controller"
import { WellbeingService } from "./wellbeing.service"

@Module({
  controllers: [WellbeingController],
  imports: [
    GamificationModule,
    MongooseModule.forFeature([
      { name: WellbeingAssessment.name, schema: WellbeingAssessmentSchema },
    ]),
  ],
  providers: [WellbeingService],
})
export class WellbeingModule {}
