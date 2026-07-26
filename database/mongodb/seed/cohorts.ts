import { Types } from "mongoose"

import { CohortModel } from "../models/cohort"
import { EnrollmentModel } from "../models/enrollment"
import { COURSE_IDS, LESSON_IDS, MODULE_IDS } from "./courses"
import { generateId } from "./generate-id"
import { SUBSCRIPTION_IDS } from "./subscriptions"
import { SEED_IDS } from "./users"

export const COHORT_IDS = {
  dataScienceFall2026: generateId(),
  dataScienceSpring2026: generateId(),
  nodeBackendSpring2026: generateId(),
  webDevSpring2026: generateId(),
  webDevSummer2026: generateId(),
}

const ENROLLMENT_IDS = {
  aliceDataScienceFall: generateId(),
  aliceWebDevSpring: generateId(),
  bobNodeBackendSpring: generateId(),
  bobWebDevSpring: generateId(),
  claraNodeBackendSpring: generateId(),
  davidDataScienceSpring: generateId(),
  davidWebDevSummer: generateId(),
  emmaDataScienceSpring: generateId(),
  emmaWebDevSpring: generateId(),
}

export async function seedCohorts() {
  const cohortObjectIds = Object.values(COHORT_IDS).map(
    (id) => new Types.ObjectId(id),
  )

  await CohortModel.deleteMany({ _id: { $in: cohortObjectIds } })
  // Delete enrollments belonging to these cohorts using a raw filter
  await EnrollmentModel.collection.deleteMany({
    cohort: { $in: cohortObjectIds },
  })
  // ── Cohorts ──────────────────────────────────────────────────────────────────
  await CohortModel.create([
    {
      _id: new Types.ObjectId(COHORT_IDS.webDevSpring2026),
      course: new Types.ObjectId(COURSE_IDS.webDev),
      endDate: new Date("2026-07-01"),
      instructorsCount: 1,
      name: "Web Dev — Printemps 2026",
      startDate: new Date("2026-04-01"),
      status: "incoming",
      studentsCount: 3,
    },
    {
      _id: new Types.ObjectId(COHORT_IDS.dataScienceFall2026),
      course: new Types.ObjectId(COURSE_IDS.dataScience),
      endDate: new Date("2026-12-01"),
      instructorsCount: 1,
      name: "Data Science — Automne 2026",
      startDate: new Date("2026-09-01"),
      status: "incoming",
      studentsCount: 1,
    },
    {
      _id: new Types.ObjectId(COHORT_IDS.webDevSummer2026),
      course: new Types.ObjectId(COURSE_IDS.webDev),
      endDate: new Date("2026-10-15"),
      instructorsCount: 1,
      name: "Web Dev — Été 2026",
      startDate: new Date("2026-07-15"),
      status: "incoming",
      studentsCount: 1,
    },
    {
      _id: new Types.ObjectId(COHORT_IDS.nodeBackendSpring2026),
      course: new Types.ObjectId(COURSE_IDS.nodeBackend),
      endDate: new Date("2026-07-15"),
      instructorsCount: 1,
      name: "Node.js Backend — Printemps 2026",
      startDate: new Date("2026-04-15"),
      status: "incoming",
      studentsCount: 2,
    },
    {
      _id: new Types.ObjectId(COHORT_IDS.dataScienceSpring2026),
      course: new Types.ObjectId(COURSE_IDS.dataScience),
      endDate: new Date("2026-07-01"),
      instructorsCount: 1,
      name: "Data Science — Printemps 2026",
      startDate: new Date("2026-04-01"),
      status: "incoming",
      studentsCount: 2,
    },
  ])

  // ── Enrollments ──────────────────────────────────────────────────────────────
  await EnrollmentModel.create([
    // Alice — Web Dev Spring (active)
    {
      _id: new Types.ObjectId(ENROLLMENT_IDS.aliceWebDevSpring),
      cohort: new Types.ObjectId(COHORT_IDS.webDevSpring2026),
      completedLessonsCount: 4,
      enrolledAt: new Date("2026-03-10"),
      lessonProgressPointer: new Types.ObjectId(LESSON_IDS.jsFunctions),
      moduleProgressPointer: new Types.ObjectId(MODULE_IDS.javascript),
      score: 100,
      student: new Types.ObjectId(SEED_IDS.student1),
      subscription: new Types.ObjectId(SUBSCRIPTION_IDS.aliceWebDev),
    },
    // Bob — Web Dev Spring (pending)
    {
      _id: new Types.ObjectId(ENROLLMENT_IDS.bobWebDevSpring),
      cohort: new Types.ObjectId(COHORT_IDS.webDevSpring2026),
      completedLessonsCount: 1,
      enrolledAt: new Date("2026-03-11"),
      lessonProgressPointer: new Types.ObjectId(LESSON_IDS.cssFlexbox),
      moduleProgressPointer: new Types.ObjectId(MODULE_IDS.htmlCss),
      score: 100,
      student: new Types.ObjectId(SEED_IDS.student2),
      subscription: new Types.ObjectId(SUBSCRIPTION_IDS.bobWebDev),
    },
    // Alice — Data Science Fall (active)
    {
      _id: new Types.ObjectId(ENROLLMENT_IDS.aliceDataScienceFall),
      cohort: new Types.ObjectId(COHORT_IDS.dataScienceFall2026),
      completedLessonsCount: 0,
      enrolledAt: new Date("2026-03-10"),
      score: 0,
      student: new Types.ObjectId(SEED_IDS.student1),
      subscription: new Types.ObjectId(SUBSCRIPTION_IDS.aliceDataScience),
    },
    // Clara — Node Backend Spring (active)
    {
      _id: new Types.ObjectId(ENROLLMENT_IDS.claraNodeBackendSpring),
      cohort: new Types.ObjectId(COHORT_IDS.nodeBackendSpring2026),
      completedLessonsCount: 1,
      enrolledAt: new Date("2026-03-15"),
      lessonProgressPointer: new Types.ObjectId(LESSON_IDS.nodeModules),
      moduleProgressPointer: new Types.ObjectId(MODULE_IDS.nodeEssentials),
      score: 100,
      student: new Types.ObjectId(SEED_IDS.student3),
      subscription: new Types.ObjectId(SUBSCRIPTION_IDS.claraNodeBackend),
    },
    // David — Web Dev Summer (active)
    {
      _id: new Types.ObjectId(ENROLLMENT_IDS.davidWebDevSummer),
      cohort: new Types.ObjectId(COHORT_IDS.webDevSummer2026),
      completedLessonsCount: 0,
      enrolledAt: new Date("2026-03-20"),
      score: 0,
      student: new Types.ObjectId(SEED_IDS.student4),
      subscription: new Types.ObjectId(SUBSCRIPTION_IDS.davidWebDev),
    },
    // Emma — Data Science Spring (active)
    {
      _id: new Types.ObjectId(ENROLLMENT_IDS.emmaDataScienceSpring),
      cohort: new Types.ObjectId(COHORT_IDS.dataScienceSpring2026),
      completedLessonsCount: 1,
      enrolledAt: new Date("2026-03-18"),
      lessonProgressPointer: new Types.ObjectId(
        LESSON_IDS.pythonDataStructures,
      ),
      moduleProgressPointer: new Types.ObjectId(MODULE_IDS.python),
      score: 100,
      student: new Types.ObjectId(SEED_IDS.student5),
      subscription: new Types.ObjectId(SUBSCRIPTION_IDS.emmaDataScience),
    },
    // David — Data Science Spring (pending)
    {
      _id: new Types.ObjectId(ENROLLMENT_IDS.davidDataScienceSpring),
      cohort: new Types.ObjectId(COHORT_IDS.dataScienceSpring2026),
      completedLessonsCount: 0,
      enrolledAt: new Date("2026-03-21"),
      score: 0,
      student: new Types.ObjectId(SEED_IDS.student4),
      subscription: new Types.ObjectId(SUBSCRIPTION_IDS.davidDataScience),
    },
    // Bob — Node Backend Spring (active)
    {
      _id: new Types.ObjectId(ENROLLMENT_IDS.bobNodeBackendSpring),
      cohort: new Types.ObjectId(COHORT_IDS.nodeBackendSpring2026),
      completedLessonsCount: 0,
      enrolledAt: new Date("2026-03-12"),
      score: 0,
      student: new Types.ObjectId(SEED_IDS.student2),
      subscription: new Types.ObjectId(SUBSCRIPTION_IDS.bobNodeBackend),
    },
    // Emma — Web Dev Spring (waitlisted — pas de progress pointer)
    {
      _id: new Types.ObjectId(ENROLLMENT_IDS.emmaWebDevSpring),
      cohort: new Types.ObjectId(COHORT_IDS.webDevSpring2026),
      completedLessonsCount: 0,
      enrolledAt: new Date("2026-03-22"),
      score: 0,
      student: new Types.ObjectId(SEED_IDS.student5),
      subscription: new Types.ObjectId(SUBSCRIPTION_IDS.emmaWebDev),
    },
  ] as any[])

  console.log("  ✅ Cohorts seeded (5 cohorts, 9 enrollments)")
}
