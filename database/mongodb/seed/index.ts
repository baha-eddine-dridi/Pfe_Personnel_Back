import * as dotenv from "dotenv"
import { existsSync } from "fs"
import mongoose from "mongoose"
import * as path from "path"

import { seedBankTransfers } from "./bank-transfers"
import { seedCategories } from "./categories"
import { seedCohorts } from "./cohorts"
import { seedCourses } from "./courses"
import { seedExtraCourses } from "./extra-courses"
import { seedPlans } from "./plans"
import { seedProgress } from "./progress"
import { seedQuizAnswers } from "./quiz-answers"
import { seedSubscriptions } from "./subscriptions"
import { seedUsers } from "./users"
import { seedVouchers } from "./vouchers"

const envFilePathURL = path.join(__dirname, "../../../.env")
dotenv.config({ override: true, path: envFilePathURL })

function getMongoUrl() {
  const explicitSeedUrl = process.env.MONGODB_SEED_URL ?? process.argv[2]

  if (explicitSeedUrl) {
    return explicitSeedUrl
  }

  if (process.env.ENV === "production" || isRunningInDocker()) {
    return process.env.MONGODB_URL
  }

  return process.env.MONGODB_DEV_URL ?? process.env.MONGODB_URL
}

function isRunningInDocker() {
  return existsSync("/.dockerenv")
}

function sanitizeMongoUrl(url: string) {
  return url.replace(/\/\/([^:@/]+):([^@/]+)@/, "//$1:***@")
}

async function seed() {
  try {
    const mongoUrl = getMongoUrl()

    if (!mongoUrl) {
      throw new Error(
        "Missing MongoDB connection string. Set MONGODB_SEED_URL, MONGODB_DEV_URL, or MONGODB_URL.",
      )
    }

    console.log(`🌱 Connecting to ${sanitizeMongoUrl(mongoUrl)}`)

    await mongoose.connect(mongoUrl)

    console.log("🌱 Started seeding database...\n")

    await seedUsers()
    await seedCategories()
    await seedCourses()
    await seedExtraCourses()
    await seedPlans()
    await seedCohorts()
    await seedSubscriptions()
    await seedBankTransfers()
    await seedVouchers()
    await seedProgress()
    await seedQuizAnswers()

    console.log("\n🌱 Seeding complete ✅")
  } catch (error: unknown) {
    console.log("❌ Seeding error:")
    console.log(error instanceof Error ? error.message : error)
  } finally {
    await mongoose.disconnect()
  }
}

seed()
