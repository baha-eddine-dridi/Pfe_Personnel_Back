import * as dotenv from "dotenv"
import { existsSync } from "fs"
import mongoose from "mongoose"
import * as path from "path"

import { PlanModel } from "../models/plan"

const envFilePathURL = path.join(__dirname, "../../../.env")
dotenv.config({ override: true, path: envFilePathURL })

function getMongoUrl() {
  const explicitSeedUrl = process.env.MONGODB_SEED_URL ?? process.argv[2]
  if (explicitSeedUrl) return explicitSeedUrl
  if (process.env.ENV === "production" || isRunningInDocker())
    return process.env.MONGODB_URL
  return process.env.MONGODB_DEV_URL ?? process.env.MONGODB_URL
}

function isRunningInDocker() {
  return existsSync("/.dockerenv")
}

async function run() {
  try {
    const mongoUrl = getMongoUrl()
    if (!mongoUrl) {
      throw new Error(
        "Missing MongoDB connection string. Set MONGODB_SEED_URL, MONGODB_DEV_URL, or MONGODB_URL.",
      )
    }

    console.log(`Connecting to ${sanitizeMongoUrl(mongoUrl)}`)
    await mongoose.connect(mongoUrl)
    await upsertPlans()
    console.log("OK Plans upserted (basic, normal, pro, max)")
  } catch (error: unknown) {
    console.log("Plans seed error:")
    console.log(error instanceof Error ? error.message : error)
    process.exitCode = 1
  } finally {
    await mongoose.disconnect()
  }
}

function sanitizeMongoUrl(url: string) {
  return url.replace(/\/\/([^:@/]+):([^@/]+)@/, "//$1:***@")
}

async function upsertPlans() {
  const plans = [
    {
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
  ]

  for (const plan of plans) {
    await PlanModel.updateOne(
      { code: plan.code },
      {
        $set: { ...plan, updatedAt: new Date() },
        $setOnInsert: { createdAt: new Date() },
      },
      { upsert: true },
    )
  }
}

run()
