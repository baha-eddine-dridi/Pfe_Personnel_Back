import { NestFactory } from "@nestjs/core"
import { EventBus } from "@nestjs/cqrs"

import { CohortCreatedEvent } from "./src/domain/cohort/events/cohort.events"
import { AppModule } from "./src/modules/app.module"

async function main() {
  const app = await NestFactory.createApplicationContext(AppModule)
  const eventBus = app.get(EventBus)

  const cohortId = "6a04f080f37f0eebd8078ca0"
  const courseId = "6a04ee6b761b71289ad805db"

  console.log(
    `Publishing CohortCreatedEvent: cohort=${cohortId}, course=${courseId}`,
  )
  eventBus.publish(new CohortCreatedEvent(cohortId, courseId))

  // Give handlers time to process
  await new Promise((r) => setTimeout(r, 5000))
  console.log("Done — check logs and DB for auto-enrollment")
  await app.close()
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
