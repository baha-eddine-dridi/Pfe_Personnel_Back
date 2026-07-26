import * as dotenv from "dotenv"
import { existsSync } from "fs"
import mongoose from "mongoose"
import * as path from "path"

const envFilePathURL = path.join(__dirname, "../../../.env")
dotenv.config({ override: true, path: envFilePathURL })
//test
async function findOrphanIds(
  collectionName: string,
  validUserIds: mongoose.Types.ObjectId[],
) {
  const docs = await mongoose.connection
    .collection(collectionName)
    .find(
      { student: { $nin: validUserIds } },
      { projection: { _id: 1, student: 1 } },
    )
    .toArray()

  return docs.map((doc) => doc._id)
}

function getMongoUrl() {
  const explicitUrl = process.env.MONGODB_SEED_URL ?? process.argv[2]
  if (explicitUrl && !explicitUrl.startsWith("--")) return explicitUrl
  if (process.env.ENV === "production" || isRunningInDocker())
    return process.env.MONGODB_URL
  return process.env.MONGODB_DEV_URL ?? process.env.MONGODB_URL
}

function isRunningInDocker() {
  return existsSync("/.dockerenv")
}

async function run() {
  const apply = process.argv.includes("--apply")

  try {
    const mongoUrl = getMongoUrl()
    if (!mongoUrl) {
      throw new Error(
        "Missing MongoDB connection string. Set MONGODB_SEED_URL, MONGODB_DEV_URL, or MONGODB_URL.",
      )
    }

    console.log(`Connecting to ${sanitizeMongoUrl(mongoUrl)}`)
    await mongoose.connect(mongoUrl)

    const users = await mongoose.connection
      .collection("users")
      .find({ deletedAt: { $exists: false } }, { projection: { _id: 1 } })
      .toArray()
    const validUserIds = users.map(
      (user) => user._id as mongoose.Types.ObjectId,
    )

    const collections = [
      "enrollments",
      "subscriptions",
      "lesson_progress",
      "module_progress",
      "voucher_requests",
    ]

    console.log(
      apply
        ? "Apply mode: deleting orphan student data."
        : "Dry run: no data will be deleted.",
    )

    for (const collectionName of collections) {
      const orphanIds = await findOrphanIds(collectionName, validUserIds)
      console.log(`${collectionName}: ${orphanIds.length} orphan document(s)`)

      if (apply && orphanIds.length > 0) {
        await mongoose.connection
          .collection(collectionName)
          .deleteMany({ _id: { $in: orphanIds } })
      }
    }

    if (!apply) {
      console.log("Run again with --apply to delete these orphan documents.")
    } else {
      console.log("OK orphan student data cleaned.")
    }
  } catch (error: unknown) {
    console.log("Cleanup error:")
    console.log(error instanceof Error ? error.message : error)
    process.exitCode = 1
  } finally {
    await mongoose.disconnect()
  }
}

function sanitizeMongoUrl(url: string) {
  return url.replace(/\/\/([^:@/]+):([^@/]+)@/, "//$1:***@")
}

run()
