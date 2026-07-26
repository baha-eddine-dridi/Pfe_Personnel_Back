import { Types } from "mongoose"

import { QuizAnswerModel } from "../models/quiz-answer"
import { COHORT_IDS } from "./cohorts"
import { COURSE_IDS, LESSON_IDS, QUIZ_IDS } from "./courses"
import { generateId } from "./generate-id"
import { SEED_IDS } from "./users"

export async function seedQuizAnswers() {
  const ANSWER_IDS = Array.from({ length: 16 }, () => generateId())

  await QuizAnswerModel.deleteMany({
    _id: { $in: ANSWER_IDS.map((id) => new Types.ObjectId(id)) },
  })

  await QuizAnswerModel.create([
    // ── Alice — HTML Basics ──────────────────────────────────────────────────
    {
      _id: new Types.ObjectId(ANSWER_IDS[0]),
      answer: [0],
      answeredAt: new Date("2026-03-12"),
      cohort: new Types.ObjectId(COHORT_IDS.webDevSpring2026),
      course: new Types.ObjectId(COURSE_IDS.webDev),
      lesson: new Types.ObjectId(LESSON_IDS.htmlBasics),
      question: new Types.ObjectId(QUIZ_IDS.q001),
      score: 1,
      status: "correct",
      student: new Types.ObjectId(SEED_IDS.student1),
    },
    {
      _id: new Types.ObjectId(ANSWER_IDS[1]),
      answer: [2],
      answeredAt: new Date("2026-03-12"),
      cohort: new Types.ObjectId(COHORT_IDS.webDevSpring2026),
      course: new Types.ObjectId(COURSE_IDS.webDev),
      lesson: new Types.ObjectId(LESSON_IDS.htmlBasics),
      question: new Types.ObjectId(QUIZ_IDS.q002),
      score: 1,
      status: "correct",
      student: new Types.ObjectId(SEED_IDS.student1),
    },
    // ── Alice — CSS Flexbox ──────────────────────────────────────────────────
    {
      _id: new Types.ObjectId(ANSWER_IDS[2]),
      answer: [1],
      answeredAt: new Date("2026-03-14"),
      cohort: new Types.ObjectId(COHORT_IDS.webDevSpring2026),
      course: new Types.ObjectId(COURSE_IDS.webDev),
      lesson: new Types.ObjectId(LESSON_IDS.cssFlexbox),
      question: new Types.ObjectId(QUIZ_IDS.q003),
      score: 1,
      status: "correct",
      student: new Types.ObjectId(SEED_IDS.student1),
    },
    {
      _id: new Types.ObjectId(ANSWER_IDS[3]),
      answer: [0],
      answeredAt: new Date("2026-03-14"),
      cohort: new Types.ObjectId(COHORT_IDS.webDevSpring2026),
      course: new Types.ObjectId(COURSE_IDS.webDev),
      lesson: new Types.ObjectId(LESSON_IDS.cssFlexbox),
      question: new Types.ObjectId(QUIZ_IDS.q004),
      score: 1,
      status: "correct",
      student: new Types.ObjectId(SEED_IDS.student1),
    },
    // ── Alice — CSS Grid ─────────────────────────────────────────────────────
    {
      _id: new Types.ObjectId(ANSWER_IDS[4]),
      answer: [2],
      answeredAt: new Date("2026-03-16"),
      cohort: new Types.ObjectId(COHORT_IDS.webDevSpring2026),
      course: new Types.ObjectId(COURSE_IDS.webDev),
      lesson: new Types.ObjectId(LESSON_IDS.cssGrid),
      question: new Types.ObjectId(QUIZ_IDS.q005),
      score: 1,
      status: "correct",
      student: new Types.ObjectId(SEED_IDS.student1),
    },
    {
      _id: new Types.ObjectId(ANSWER_IDS[5]),
      answer: [1],
      answeredAt: new Date("2026-03-16"),
      cohort: new Types.ObjectId(COHORT_IDS.webDevSpring2026),
      course: new Types.ObjectId(COURSE_IDS.webDev),
      lesson: new Types.ObjectId(LESSON_IDS.cssGrid),
      question: new Types.ObjectId(QUIZ_IDS.q006),
      score: 1,
      status: "correct",
      student: new Types.ObjectId(SEED_IDS.student1),
    },
    // ── Alice — JS Variables ─────────────────────────────────────────────────
    {
      _id: new Types.ObjectId(ANSWER_IDS[6]),
      answer: [0],
      answeredAt: new Date("2026-03-18"),
      cohort: new Types.ObjectId(COHORT_IDS.webDevSpring2026),
      course: new Types.ObjectId(COURSE_IDS.webDev),
      lesson: new Types.ObjectId(LESSON_IDS.jsVariables),
      question: new Types.ObjectId(QUIZ_IDS.q007),
      score: 1,
      status: "correct",
      student: new Types.ObjectId(SEED_IDS.student1),
    },
    {
      _id: new Types.ObjectId(ANSWER_IDS[7]),
      answer: [2],
      answeredAt: new Date("2026-03-18"),
      cohort: new Types.ObjectId(COHORT_IDS.webDevSpring2026),
      course: new Types.ObjectId(COURSE_IDS.webDev),
      lesson: new Types.ObjectId(LESSON_IDS.jsVariables),
      question: new Types.ObjectId(QUIZ_IDS.q008),
      score: 1,
      status: "correct",
      student: new Types.ObjectId(SEED_IDS.student1),
    },
    // ── Bob — HTML Basics ────────────────────────────────────────────────────
    {
      _id: new Types.ObjectId(ANSWER_IDS[8]),
      answer: [0],
      answeredAt: new Date("2026-03-13"),
      cohort: new Types.ObjectId(COHORT_IDS.webDevSpring2026),
      course: new Types.ObjectId(COURSE_IDS.webDev),
      lesson: new Types.ObjectId(LESSON_IDS.htmlBasics),
      question: new Types.ObjectId(QUIZ_IDS.q001),
      score: 1,
      status: "correct",
      student: new Types.ObjectId(SEED_IDS.student2),
    },
    {
      _id: new Types.ObjectId(ANSWER_IDS[9]),
      answer: [1],
      answeredAt: new Date("2026-03-13"),
      cohort: new Types.ObjectId(COHORT_IDS.webDevSpring2026),
      course: new Types.ObjectId(COURSE_IDS.webDev),
      lesson: new Types.ObjectId(LESSON_IDS.htmlBasics),
      question: new Types.ObjectId(QUIZ_IDS.q002),
      score: 0,
      status: "wrong",
      student: new Types.ObjectId(SEED_IDS.student2),
    },
    // ── Bob — CSS Flexbox ────────────────────────────────────────────────────
    {
      _id: new Types.ObjectId(ANSWER_IDS[10]),
      answer: [1],
      answeredAt: new Date("2026-03-15"),
      cohort: new Types.ObjectId(COHORT_IDS.webDevSpring2026),
      course: new Types.ObjectId(COURSE_IDS.webDev),
      lesson: new Types.ObjectId(LESSON_IDS.cssFlexbox),
      question: new Types.ObjectId(QUIZ_IDS.q003),
      score: 1,
      status: "correct",
      student: new Types.ObjectId(SEED_IDS.student2),
    },
    // ── Clara — Node Intro ───────────────────────────────────────────────────
    {
      _id: new Types.ObjectId(ANSWER_IDS[11]),
      answer: [0],
      answeredAt: new Date("2026-03-17"),
      cohort: new Types.ObjectId(COHORT_IDS.nodeBackendSpring2026),
      course: new Types.ObjectId(COURSE_IDS.nodeBackend),
      lesson: new Types.ObjectId(LESSON_IDS.nodeIntro),
      question: new Types.ObjectId(QUIZ_IDS.q035),
      score: 1,
      status: "correct",
      student: new Types.ObjectId(SEED_IDS.student3),
    },
    {
      _id: new Types.ObjectId(ANSWER_IDS[12]),
      answer: [2],
      answeredAt: new Date("2026-03-17"),
      cohort: new Types.ObjectId(COHORT_IDS.nodeBackendSpring2026),
      course: new Types.ObjectId(COURSE_IDS.nodeBackend),
      lesson: new Types.ObjectId(LESSON_IDS.nodeIntro),
      question: new Types.ObjectId(QUIZ_IDS.q036),
      score: 1,
      status: "correct",
      student: new Types.ObjectId(SEED_IDS.student3),
    },
    // ── Emma — Python Intro ──────────────────────────────────────────────────
    {
      _id: new Types.ObjectId(ANSWER_IDS[13]),
      answer: [2],
      answeredAt: new Date("2026-03-20"),
      cohort: new Types.ObjectId(COHORT_IDS.dataScienceSpring2026),
      course: new Types.ObjectId(COURSE_IDS.dataScience),
      lesson: new Types.ObjectId(LESSON_IDS.pythonIntro),
      question: new Types.ObjectId(QUIZ_IDS.q019),
      score: 1,
      status: "correct",
      student: new Types.ObjectId(SEED_IDS.student5),
    },
    {
      _id: new Types.ObjectId(ANSWER_IDS[14]),
      answer: [0],
      answeredAt: new Date("2026-03-20"),
      cohort: new Types.ObjectId(COHORT_IDS.dataScienceSpring2026),
      course: new Types.ObjectId(COURSE_IDS.dataScience),
      lesson: new Types.ObjectId(LESSON_IDS.pythonIntro),
      question: new Types.ObjectId(QUIZ_IDS.q020),
      score: 1,
      status: "correct",
      student: new Types.ObjectId(SEED_IDS.student5),
    },
    // ── David — JS Variables (réponse incorrecte) ────────────────────────────
    {
      _id: new Types.ObjectId(ANSWER_IDS[15]),
      answer: [2],
      answeredAt: new Date("2026-03-22"),
      cohort: new Types.ObjectId(COHORT_IDS.webDevSummer2026),
      course: new Types.ObjectId(COURSE_IDS.webDev),
      lesson: new Types.ObjectId(LESSON_IDS.jsVariables),
      question: new Types.ObjectId(QUIZ_IDS.q007),
      score: 0,
      status: "wrong",
      student: new Types.ObjectId(SEED_IDS.student4),
    },
  ] as any[])

  console.log("  ✅ Quiz answers seeded (16 answers)")
}
