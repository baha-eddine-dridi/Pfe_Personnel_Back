import { Types } from "mongoose"

import { lessonProgressModel } from "../models/lesson-progress"
import { ModuleProgressModel } from "../models/module-progress"
import { COHORT_IDS } from "./cohorts"
import { COURSE_IDS, LESSON_IDS, MODULE_IDS } from "./courses"
import { generateId } from "./generate-id"
import { SEED_IDS } from "./users"

export async function seedProgress() {
  const LESSON_PROGRESS_IDS = Array.from({ length: 10 }, () => generateId())
  const MODULE_PROGRESS_IDS = Array.from({ length: 4 }, () => generateId())

  await lessonProgressModel.deleteMany({
    _id: { $in: LESSON_PROGRESS_IDS.map((id) => new Types.ObjectId(id)) },
  })
  await ModuleProgressModel.deleteMany({
    _id: { $in: MODULE_PROGRESS_IDS.map((id) => new Types.ObjectId(id)) },
  })

  // ── Lesson Progress ───────────────────────────────────────────────────────────
  await lessonProgressModel.create([
    // Alice — HTML/CSS module (tout complété)
    {
      _id: new Types.ObjectId(LESSON_PROGRESS_IDS[0]),
      cohort: new Types.ObjectId(COHORT_IDS.webDevSpring2026),
      completedAt: new Date("2026-04-02"),
      completedQuestionsCount: 3,
      course: new Types.ObjectId(COURSE_IDS.webDev),
      lesson: new Types.ObjectId(LESSON_IDS.htmlBasics),
      score: 3,
      startedAt: new Date("2026-04-02"),
      status: "completed",
      student: new Types.ObjectId(SEED_IDS.student1),
    },
    {
      _id: new Types.ObjectId(LESSON_PROGRESS_IDS[1]),
      cohort: new Types.ObjectId(COHORT_IDS.webDevSpring2026),
      completedAt: new Date("2026-04-03"),
      completedQuestionsCount: 2,
      course: new Types.ObjectId(COURSE_IDS.webDev),
      lesson: new Types.ObjectId(LESSON_IDS.cssFlexbox),
      score: 2,
      startedAt: new Date("2026-04-03"),
      status: "completed",
      student: new Types.ObjectId(SEED_IDS.student1),
    },
    {
      _id: new Types.ObjectId(LESSON_PROGRESS_IDS[2]),
      cohort: new Types.ObjectId(COHORT_IDS.webDevSpring2026),
      completedAt: new Date("2026-04-04"),
      completedQuestionsCount: 2,
      course: new Types.ObjectId(COURSE_IDS.webDev),
      lesson: new Types.ObjectId(LESSON_IDS.cssGrid),
      score: 1,
      startedAt: new Date("2026-04-04"),
      status: "completed",
      student: new Types.ObjectId(SEED_IDS.student1),
    },
    // Alice — JavaScript module (en cours)
    {
      _id: new Types.ObjectId(LESSON_PROGRESS_IDS[3]),
      cohort: new Types.ObjectId(COHORT_IDS.webDevSpring2026),
      completedAt: new Date("2026-04-07"),
      completedQuestionsCount: 3,
      course: new Types.ObjectId(COURSE_IDS.webDev),
      lesson: new Types.ObjectId(LESSON_IDS.jsVariables),
      score: 2,
      startedAt: new Date("2026-04-07"),
      status: "completed",
      student: new Types.ObjectId(SEED_IDS.student1),
    },
    {
      _id: new Types.ObjectId(LESSON_PROGRESS_IDS[4]),
      cohort: new Types.ObjectId(COHORT_IDS.webDevSpring2026),
      completedQuestionsCount: 0,
      course: new Types.ObjectId(COURSE_IDS.webDev),
      lesson: new Types.ObjectId(LESSON_IDS.jsFunctions),
      score: 0,
      startedAt: new Date("2026-04-08"),
      status: "started",
      student: new Types.ObjectId(SEED_IDS.student1),
    },
    // Bob — HTML/CSS module (commencé)
    {
      _id: new Types.ObjectId(LESSON_PROGRESS_IDS[5]),
      cohort: new Types.ObjectId(COHORT_IDS.webDevSpring2026),
      completedAt: new Date("2026-04-02"),
      completedQuestionsCount: 3,
      course: new Types.ObjectId(COURSE_IDS.webDev),
      lesson: new Types.ObjectId(LESSON_IDS.htmlBasics),
      score: 2,
      startedAt: new Date("2026-04-02"),
      status: "completed",
      student: new Types.ObjectId(SEED_IDS.student2),
    },
    {
      _id: new Types.ObjectId(LESSON_PROGRESS_IDS[6]),
      cohort: new Types.ObjectId(COHORT_IDS.webDevSpring2026),
      completedQuestionsCount: 0,
      course: new Types.ObjectId(COURSE_IDS.webDev),
      lesson: new Types.ObjectId(LESSON_IDS.cssFlexbox),
      score: 0,
      startedAt: new Date("2026-04-03"),
      status: "started",
      student: new Types.ObjectId(SEED_IDS.student2),
    },
    // Clara — Node Backend (commencé)
    {
      _id: new Types.ObjectId(LESSON_PROGRESS_IDS[7]),
      cohort: new Types.ObjectId(COHORT_IDS.nodeBackendSpring2026),
      completedAt: new Date("2026-04-16"),
      completedQuestionsCount: 2,
      course: new Types.ObjectId(COURSE_IDS.nodeBackend),
      lesson: new Types.ObjectId(LESSON_IDS.nodeIntro),
      score: 2,
      startedAt: new Date("2026-04-16"),
      status: "completed",
      student: new Types.ObjectId(SEED_IDS.student3),
    },
    {
      _id: new Types.ObjectId(LESSON_PROGRESS_IDS[8]),
      cohort: new Types.ObjectId(COHORT_IDS.nodeBackendSpring2026),
      completedQuestionsCount: 0,
      course: new Types.ObjectId(COURSE_IDS.nodeBackend),
      lesson: new Types.ObjectId(LESSON_IDS.nodeModules),
      score: 0,
      startedAt: new Date("2026-04-17"),
      status: "started",
      student: new Types.ObjectId(SEED_IDS.student3),
    },
    // Emma — Data Science (commencé)
    {
      _id: new Types.ObjectId(LESSON_PROGRESS_IDS[9]),
      cohort: new Types.ObjectId(COHORT_IDS.dataScienceSpring2026),
      completedAt: new Date("2026-04-02"),
      completedQuestionsCount: 2,
      course: new Types.ObjectId(COURSE_IDS.dataScience),
      lesson: new Types.ObjectId(LESSON_IDS.pythonIntro),
      score: 1,
      startedAt: new Date("2026-04-02"),
      status: "completed",
      student: new Types.ObjectId(SEED_IDS.student5),
    },
  ] as any[])

  // ── Module Progress ───────────────────────────────────────────────────────────
  await ModuleProgressModel.create([
    // Alice — HTML/CSS (complété)
    {
      _id: new Types.ObjectId(MODULE_PROGRESS_IDS[0]),
      cohort: new Types.ObjectId(COHORT_IDS.webDevSpring2026),
      completedAt: new Date("2026-04-04"),
      completedLessonsCount: 3,
      course: new Types.ObjectId(COURSE_IDS.webDev),
      module: new Types.ObjectId(MODULE_IDS.htmlCss),
      score: 6,
      startedAt: new Date("2026-04-02"),
      status: "completed",
      student: new Types.ObjectId(SEED_IDS.student1),
    },
    // Alice — JavaScript (en cours)
    {
      _id: new Types.ObjectId(MODULE_PROGRESS_IDS[1]),
      cohort: new Types.ObjectId(COHORT_IDS.webDevSpring2026),
      completedLessonsCount: 1,
      course: new Types.ObjectId(COURSE_IDS.webDev),
      module: new Types.ObjectId(MODULE_IDS.javascript),
      score: 2,
      startedAt: new Date("2026-04-07"),
      status: "started",
      student: new Types.ObjectId(SEED_IDS.student1),
    },
    // Clara — Node Essentials (en cours)
    {
      _id: new Types.ObjectId(MODULE_PROGRESS_IDS[2]),
      cohort: new Types.ObjectId(COHORT_IDS.nodeBackendSpring2026),
      completedLessonsCount: 1,
      course: new Types.ObjectId(COURSE_IDS.nodeBackend),
      module: new Types.ObjectId(MODULE_IDS.nodeEssentials),
      score: 2,
      startedAt: new Date("2026-04-16"),
      status: "started",
      student: new Types.ObjectId(SEED_IDS.student3),
    },
    // Emma — Python (en cours)
    {
      _id: new Types.ObjectId(MODULE_PROGRESS_IDS[3]),
      cohort: new Types.ObjectId(COHORT_IDS.dataScienceSpring2026),
      completedLessonsCount: 1,
      course: new Types.ObjectId(COURSE_IDS.dataScience),
      module: new Types.ObjectId(MODULE_IDS.python),
      score: 1,
      startedAt: new Date("2026-04-02"),
      status: "started",
      student: new Types.ObjectId(SEED_IDS.student5),
    },
  ] as any[])

  console.log("  ✅ Progress seeded (10 lesson progress, 4 module progress)")
}
