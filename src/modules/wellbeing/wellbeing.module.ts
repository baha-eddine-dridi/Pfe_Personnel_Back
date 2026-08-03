import { Module } from "@nestjs/common"
import { MongooseModule } from "@nestjs/mongoose"

import {
  WellbeingAssessment,
  WellbeingAssessmentSchema,
} from "../../../database/mongodb/models/wellbeing-assessment"
import { WellbeingController } from "./wellbeing.controller"
import { WellbeingService } from "./wellbeing.service"

@Module({
  controllers: [WellbeingController],
  imports: [
    MongooseModule.forFeature([
      { name: WellbeingAssessment.name, schema: WellbeingAssessmentSchema },
    ]),
  ],
  providers: [WellbeingService],
})
export class WellbeingModule {}
