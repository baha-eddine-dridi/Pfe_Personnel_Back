import { Types } from "mongoose"

import { PlanModel } from "../models/plan"
import { generateId } from "./generate-id"

export const PLAN_IDS = {
  basic: generateId(),
  max: generateId(),
  normal: generateId(),
  pro: generateId(),
}

export async function seedPlans() {
  await PlanModel.deleteMany({})

  await PlanModel.create([
    {
      _id: new Types.ObjectId(PLAN_IDS.basic),
      active: true,
      aiDailyCredits: 0,
      aiMaxOutputTokens: 0,
      aiMonthlyCredits: 0,
      aiQuestionsPerLesson: 0,
      code: "basic",
      description: "Acces au cours et aux quiz, sans assistant IA.",
      name: "Basic",
      price: 90,
      sortOrder: 1,
    },
    {
      _id: new Types.ObjectId(PLAN_IDS.normal),
      active: true,
      aiDailyCredits: 50,
      aiMaxOutputTokens: 500,
      aiMonthlyCredits: 1000,
      aiQuestionsPerLesson: 10,
      code: "normal",
      description:
        "Acces IA standard pour apprendre avec un quota raisonnable.",
      name: "Normal",
      price: 120,
      sortOrder: 2,
    },
    {
      _id: new Types.ObjectId(PLAN_IDS.pro),
      active: true,
      aiDailyCredits: 250,
      aiMaxOutputTokens: 1000,
      aiMonthlyCredits: 5000,
      aiQuestionsPerLesson: 30,
      code: "pro",
      description: "Plus de credits IA et de questions par lecon.",
      name: "Pro",
      price: 180,
      sortOrder: 3,
    },
    {
      _id: new Types.ObjectId(PLAN_IDS.max),
      active: true,
      aiDailyCredits: 1000,
      aiMaxOutputTokens: 1500,
      aiMonthlyCredits: 20000,
      aiQuestionsPerLesson: 80,
      code: "max",
      description: "Quota IA avance pour un usage intensif.",
      name: "Max",
      price: 250,
      sortOrder: 4,
    },
  ])

  console.log("  OK Plans seeded (basic, normal, pro, max)")
}
