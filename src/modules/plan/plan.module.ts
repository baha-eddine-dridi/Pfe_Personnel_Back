import { Controller, Get, Module } from "@nestjs/common"
import { MongooseModule } from "@nestjs/mongoose"
import { InjectModel } from "@nestjs/mongoose"
import { Model } from "mongoose"

import { Plan, PlanSchema } from "../../../database/mongodb/models/plan"

@Controller("plans")
export class PlanController {
  constructor(
    @InjectModel(Plan.name)
    private readonly planModel: Model<Plan>,
  ) {}

  @Get()
  async listPlans() {
    return this.planModel
      .find({ active: true } as any)
      .sort({ price: 1, sortOrder: 1 })
      .select({
        _id: 1,
        aiDailyCredits: 1,
        aiMaxOutputTokens: 1,
        aiMonthlyCredits: 1,
        aiQuestionsPerLesson: 1,
        code: 1,
        description: 1,
        name: 1,
        price: 1,
      })
      .lean()
      .then((plans) =>
        plans.map((plan: any) => ({
          aiDailyCredits: plan.aiDailyCredits,
          aiMaxOutputTokens: plan.aiMaxOutputTokens,
          aiMonthlyCredits: plan.aiMonthlyCredits,
          aiQuestionsPerLesson: plan.aiQuestionsPerLesson,
          code: plan.code,
          description: plan.description,
          name: plan.name,
          planId: plan._id.toString(),
          price: plan.price,
        })),
      )
  }
}

@Module({
  controllers: [PlanController],
  imports: [
    MongooseModule.forFeature([{ name: Plan.name, schema: PlanSchema }]),
  ],
})
export class PlanModule {}
