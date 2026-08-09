import { ForbiddenException, Injectable, NotFoundException } from "@nestjs/common"
import { InjectModel } from "@nestjs/mongoose"
import { Model, Types } from "mongoose"

import { AttendanceRecord } from "../../../database/mongodb/models/attendance-record"
import { CohortInstructor } from "../../../database/mongodb/models/cohort-instructor"
import { Enrollment } from "../../../database/mongodb/models/enrollment"
import { FollowUpSession } from "../../../database/mongodb/models/follow-up-session"
import { GamificationProfile } from "../../../database/mongodb/models/gamification-profile"
import { Lesson } from "../../../database/mongodb/models/lesson"
import { LessonProgress } from "../../../database/mongodb/models/lesson-progress"
import { Module as CourseModule } from "../../../database/mongodb/models/module"
import { QuizAnswer } from "../../../database/mongodb/models/quiz-answer"
import { WellbeingAssessment } from "../../../database/mongodb/models/wellbeing-assessment"

type StudentSummary = {
  avatar: string | null
  cohortNames: string[]
  courseTitles: string[]
  email: string
  followUpPending: boolean
  fullName: string
  gamification: { badgesCount: number; level: number; totalXp: number }
  lastActivityAt: Date | null
  progressRate: number
  quizAverage: number
  studentId: string
  stressEmoji: string
  stressLevel: string | null
  wellbeingWeek: string | null
}

type WellbeingTextResponse = {
  answer: string
  id: string
  question: string
}

const WELLBEING_TEXT_QUESTION_LABELS: Record<string, string> = {
  open_1: "Comment te sens-tu par rapport a ta progression cette semaine ?",
  open_2: "Quel a ete ton plus grand stress cette semaine ?",
  open_3: "Sur quoi aimerais-tu recevoir du soutien ?",
}

type EnrollmentRow = {
  cohort: { _id: Types.ObjectId; name: string; status: string }
  course: { _id: Types.ObjectId; title: string }
  createdAt?: Date
  enrolledAt?: Date
  enrollmentId: string
  score?: number
  student: {
    _id: Types.ObjectId
    avatar?: string | null
    email?: string
    fullName?: string
  }
}

@Injectable()
export class InstructorAnalyticsService {
  constructor(
    @InjectModel(CohortInstructor.name)
    private readonly cohortInstructorModel: Model<CohortInstructor>,
    @InjectModel(Enrollment.name)
    private readonly enrollmentModel: Model<Enrollment>,
    @InjectModel(CourseModule.name)
    private readonly moduleModel: Model<CourseModule>,
    @InjectModel(Lesson.name)
    private readonly lessonModel: Model<Lesson>,
    @InjectModel(LessonProgress.name)
    private readonly lessonProgressModel: Model<LessonProgress>,
    @InjectModel(QuizAnswer.name)
    private readonly quizAnswerModel: Model<QuizAnswer>,
    @InjectModel(FollowUpSession.name)
    private readonly followUpSessionModel: Model<FollowUpSession>,
    @InjectModel(GamificationProfile.name)
    private readonly gamificationProfileModel: Model<GamificationProfile>,
    @InjectModel(AttendanceRecord.name)
    private readonly attendanceRecordModel: Model<AttendanceRecord>,
    @InjectModel(WellbeingAssessment.name)
    private readonly wellbeingModel: Model<WellbeingAssessment>,
  ) {}

  async listStudents(instructorId: string) {
    const cohortIds = await this.getInstructorCohortIds(instructorId)
    if (cohortIds.length === 0) return { stats: this.emptyStats(), students: [] }

    const enrollments = await this.getEnrollmentRows(cohortIds)
    const aggregates = await this.buildAggregates(enrollments, cohortIds)
    const students = this.buildStudentSummaries(enrollments, aggregates)

    return { stats: this.buildStats(students), students }
  }

  async getStudentDetail(instructorId: string, studentId: string) {
    if (!Types.ObjectId.isValid(studentId)) throw new NotFoundException({ code: "student_not_found" })

    const cohortIds = await this.getInstructorCohortIds(instructorId)
    if (cohortIds.length === 0) throw new ForbiddenException({ code: "resource_access_forbidden" })

    const studentObjectId = new Types.ObjectId(studentId)
    const enrollments = await this.getEnrollmentRows(cohortIds, studentObjectId)
    if (enrollments.length === 0) throw new NotFoundException({ code: "student_not_found" })

    const aggregates = await this.buildAggregates(enrollments, cohortIds)
    const [summary] = this.buildStudentSummaries(enrollments, aggregates)
    const courseIds = this.uniqueObjectIds(enrollments.map((row) => row.course._id))

    const [learningHistory, quizHistory, followUps, attendance, wellbeingHistory] = await Promise.all([
      this.getLearningHistory(studentObjectId, courseIds),
      this.getQuizHistory(studentObjectId, courseIds),
      this.getFollowUps(enrollments.map((row) => row.cohort._id), studentObjectId),
      this.getAttendance(studentObjectId),
      this.getWellbeingHistory(studentObjectId),
    ])

    return {
      attendance,
      enrollments: enrollments.map((row) => ({
        cohortId: String(row.cohort._id),
        cohortName: row.cohort.name,
        cohortStatus: row.cohort.status,
        courseId: String(row.course._id),
        courseTitle: row.course.title,
        enrolledAt: row.enrolledAt ?? row.createdAt ?? null,
        enrollmentId: row.enrollmentId,
      })),
      followUps,
      learningHistory,
      performance: {
        completedLessons: aggregates.lessonProgressByStudent.get(studentId)?.completed ?? 0,
        followUpPending: summary.followUpPending,
        progressRate: summary.progressRate,
        quizAverage: summary.quizAverage,
        quizCompleted: aggregates.quizByStudent.get(studentId)?.count ?? 0,
        totalLessons: aggregates.totalLessonsByStudent.get(studentId) ?? 0,
      },
      quizHistory,
      student: summary,
      wellbeingHistory,
    }
  }

  private async getInstructorCohortIds(instructorId: string) {
    if (!Types.ObjectId.isValid(instructorId)) return []
    const assignments = await this.cohortInstructorModel
      .find({ deletedAt: { $exists: false }, instructor: new Types.ObjectId(instructorId) } as Record<string, unknown>)
      .select("cohort")
      .lean()
      .exec()

    return assignments.map((item) => item.cohort as unknown as Types.ObjectId).filter(Boolean)
  }

  private async getEnrollmentRows(cohortIds: Types.ObjectId[], studentId?: Types.ObjectId): Promise<EnrollmentRow[]> {
    const match: Record<string, unknown> = { cohort: { $in: cohortIds }, deletedAt: { $exists: false } }
    if (studentId) match.student = studentId

    const rows = await this.enrollmentModel.aggregate([
      { $match: match },
      { $lookup: { as: "studentData", foreignField: "_id", from: "users", localField: "student" } },
      { $set: { studentData: { $arrayElemAt: ["$studentData", 0] } } },
      { $match: { "studentData.deletedAt": { $exists: false } } },
      { $lookup: { as: "cohortData", foreignField: "_id", from: "cohorts", localField: "cohort" } },
      { $set: { cohortData: { $arrayElemAt: ["$cohortData", 0] } } },
      { $match: { "cohortData.deletedAt": { $exists: false } } },
      { $lookup: { as: "courseData", foreignField: "_id", from: "courses", localField: "cohortData.course" } },
      { $set: { courseData: { $arrayElemAt: ["$courseData", 0] } } },
      {
        $project: {
          _id: 0,
          cohort: { _id: "$cohortData._id", name: "$cohortData.name", status: "$cohortData.status" },
          course: { _id: "$courseData._id", title: "$courseData.title" },
          createdAt: 1,
          enrolledAt: 1,
          enrollmentId: { $toString: "$_id" },
          score: 1,
          student: {
            _id: "$studentData._id",
            avatar: "$studentData.avatar",
            email: "$studentData.email",
            fullName: "$studentData.fullName",
          },
        },
      },
      { $sort: { enrolledAt: -1 } },
    ]).exec()

    return rows as EnrollmentRow[]
  }

  private async buildAggregates(enrollments: EnrollmentRow[], cohortIds: Types.ObjectId[]) {
    const studentIds = this.uniqueObjectIds(enrollments.map((row) => row.student._id))
    const courseIds = this.uniqueObjectIds(enrollments.map((row) => row.course._id))
    const modules = await this.moduleModel
      .find({ course: { $in: courseIds }, deletedAt: { $exists: false } } as Record<string, unknown>)
      .select("_id course")
      .lean()
      .exec()
    const moduleIds = this.uniqueObjectIds(modules.map((item) => item._id as Types.ObjectId))
    const lessons = await this.lessonModel
      .find({ deletedAt: { $exists: false }, module: { $in: moduleIds } } as Record<string, unknown>)
      .select("_id module")
      .lean()
      .exec()

    const moduleCourse = new Map<string, string>()
    modules.forEach((item) => moduleCourse.set(String(item._id), String(item.course)))

    const totalLessonsByCourse = new Map<string, number>()
    lessons.forEach((lesson) => {
      const courseId = moduleCourse.get(String(lesson.module))
      if (!courseId) return
      totalLessonsByCourse.set(courseId, (totalLessonsByCourse.get(courseId) ?? 0) + 1)
    })

    const totalLessonsByStudent = new Map<string, number>()
    enrollments.forEach((row) => {
      const studentKey = String(row.student._id)
      totalLessonsByStudent.set(studentKey, (totalLessonsByStudent.get(studentKey) ?? 0) + (totalLessonsByCourse.get(String(row.course._id)) ?? 0))
    })

    const [lessonProgress, quizAnswers, wellbeing, scheduledFollowUps, gamificationProfiles] = await Promise.all([
      this.lessonProgressModel
        .find({ course: { $in: courseIds }, student: { $in: studentIds } } as Record<string, unknown>)
        .select("student status completedAt updatedAt score")
        .lean()
        .exec(),
      this.quizAnswerModel
        .find({ course: { $in: courseIds }, student: { $in: studentIds } } as Record<string, unknown>)
        .select("student status score answeredAt updatedAt")
        .lean()
        .exec(),
      this.wellbeingModel.aggregate([
        { $match: { user: { $in: studentIds } } },
        { $sort: { createdAt: -1 } },
        { $group: { _id: "$user", doc: { $first: "$$ROOT" } } },
        { $project: { _id: 1, createdAt: "$doc.createdAt", stressLevel: "$doc.stressLevel", weekKey: "$doc.weekKey" } },
      ]),
      this.followUpSessionModel
        .find({
          cohort: { $in: cohortIds },
          deletedAt: { $exists: false },
          scheduledAt: { $gte: new Date() },
          status: "scheduled",
        } as Record<string, unknown>)
        .select("cohort")
        .lean()
        .exec(),
      this.gamificationProfileModel
        .find({ student: { $in: studentIds } } as Record<string, unknown>)
        .select("student totalXp level badges")
        .lean()
        .exec(),
    ])

    const lessonProgressByStudent = new Map<string, { completed: number; lastActivityAt: Date | null }>()
    lessonProgress.forEach((item) => {
      const key = String(item.student)
      const existing = lessonProgressByStudent.get(key) ?? { completed: 0, lastActivityAt: null }
      if (item.status === "completed") existing.completed += 1
      existing.lastActivityAt = this.latestDate(existing.lastActivityAt, item.completedAt ?? item.updatedAt ?? null)
      lessonProgressByStudent.set(key, existing)
    })

    const quizByStudent = new Map<string, { count: number; scoreSum: number; lastActivityAt: Date | null }>()
    quizAnswers.forEach((item) => {
      const key = String(item.student)
      const existing = quizByStudent.get(key) ?? { count: 0, lastActivityAt: null, scoreSum: 0 }
      existing.count += 1
      existing.scoreSum += Number(item.score ?? 0)
      existing.lastActivityAt = this.latestDate(existing.lastActivityAt, item.answeredAt ?? item.updatedAt ?? null)
      quizByStudent.set(key, existing)
    })

    const wellbeingByStudent = new Map<string, { createdAt: Date; stressLevel: string; weekKey: string }>()
    wellbeing.forEach((item) => {
      wellbeingByStudent.set(String(item._id), {
        createdAt: item.createdAt,
        stressLevel: String(item.stressLevel ?? "unknown"),
        weekKey: String(item.weekKey ?? ""),
      })
    })

    const gamificationByStudent = new Map<string, { badgesCount: number; level: number; totalXp: number }>()
    gamificationProfiles.forEach((item) => {
      gamificationByStudent.set(String(item.student), {
        badgesCount: item.badges?.length ?? 0,
        level: item.level ?? 1,
        totalXp: item.totalXp ?? 0,
      })
    })

    return {
      gamificationByStudent,
      followUpCohortIds: new Set(scheduledFollowUps.map((item) => String(item.cohort))),
      lessonProgressByStudent,
      quizByStudent,
      totalLessonsByStudent,
      wellbeingByStudent,
    }
  }

  private buildStudentSummaries(enrollments: EnrollmentRow[], aggregates: Awaited<ReturnType<typeof this.buildAggregates>>) {
    const byStudent = new Map<string, StudentSummary>()

    enrollments.forEach((row) => {
      const studentId = String(row.student._id)
      const lesson = aggregates.lessonProgressByStudent.get(studentId)
      const quiz = aggregates.quizByStudent.get(studentId)
      const wellbeing = aggregates.wellbeingByStudent.get(studentId)
      const totalLessons = aggregates.totalLessonsByStudent.get(studentId) ?? 0
      const completed = lesson?.completed ?? 0
      const current = byStudent.get(studentId)
      const base: StudentSummary = current ?? {
        avatar: row.student.avatar ?? null,
        cohortNames: [],
        courseTitles: [],
        email: row.student.email ?? "",
        followUpPending: false,
        fullName: row.student.fullName ?? "Etudiant",
        lastActivityAt: null,
        progressRate: totalLessons > 0 ? Math.round((completed / totalLessons) * 100) : 0,
        quizAverage: quiz && quiz.count > 0 ? Math.round((quiz.scoreSum / quiz.count) * 100) / 100 : 0,
        stressEmoji: this.stressEmoji(wellbeing?.stressLevel ?? null),
        stressLevel: wellbeing?.stressLevel ?? null,
        studentId,
        wellbeingWeek: wellbeing?.weekKey ?? null,
        gamification: aggregates.gamificationByStudent.get(studentId) ?? { badgesCount: 0, level: 1, totalXp: 0 },
      }

      if (!base.cohortNames.includes(row.cohort.name)) base.cohortNames.push(row.cohort.name)
      if (!base.courseTitles.includes(row.course.title)) base.courseTitles.push(row.course.title)
      base.followUpPending = base.followUpPending || aggregates.followUpCohortIds.has(String(row.cohort._id))
      base.lastActivityAt = this.latestDate(lesson?.lastActivityAt ?? null, quiz?.lastActivityAt ?? null)
      byStudent.set(studentId, base)
    })

    return Array.from(byStudent.values()).sort((a, b) => a.fullName.localeCompare(b.fullName))
  }

  private buildStats(students: StudentSummary[]) {
    if (students.length === 0) return this.emptyStats()
    return {
      averageProgress: Math.round(students.reduce((sum, item) => sum + item.progressRate, 0) / students.length),
      averageQuiz: Math.round(students.reduce((sum, item) => sum + item.quizAverage, 0) / students.length),
      followUpPendingCount: students.filter((item) => item.followUpPending).length,
      highStressCount: students.filter((item) => ["high", "critical"].includes(String(item.stressLevel))).length,
      averageXp: Math.round(students.reduce((sum, item) => sum + item.gamification.totalXp, 0) / students.length),
      totalBadges: students.reduce((sum, item) => sum + item.gamification.badgesCount, 0),
      totalStudents: students.length,
    }
  }

  private emptyStats() {
    return { averageProgress: 0, averageQuiz: 0, averageXp: 0, followUpPendingCount: 0, highStressCount: 0, totalBadges: 0, totalStudents: 0 }
  }

  private async getLearningHistory(studentId: Types.ObjectId, courseIds: Types.ObjectId[]) {
    return this.lessonProgressModel.aggregate([
      { $match: { course: { $in: courseIds }, student: studentId } },
      { $sort: { updatedAt: -1 } },
      { $limit: 30 },
      { $lookup: { as: "lessonData", foreignField: "_id", from: "lessons", localField: "lesson" } },
      { $lookup: { as: "courseData", foreignField: "_id", from: "courses", localField: "course" } },
      { $set: { courseData: { $arrayElemAt: ["$courseData", 0] }, lessonData: { $arrayElemAt: ["$lessonData", 0] } } },
      { $project: { _id: 0, completedAt: 1, courseTitle: "$courseData.title", lessonId: { $toString: "$lesson" }, lessonTitle: "$lessonData.title", score: 1, startedAt: 1, status: 1, updatedAt: 1 } },
    ]).exec()
  }

  private async getQuizHistory(studentId: Types.ObjectId, courseIds: Types.ObjectId[]) {
    return this.quizAnswerModel.aggregate([
      { $match: { course: { $in: courseIds }, student: studentId } },
      { $sort: { answeredAt: -1 } },
      { $limit: 30 },
      { $lookup: { as: "lessonData", foreignField: "_id", from: "lessons", localField: "lesson" } },
      { $lookup: { as: "questionData", foreignField: "_id", from: "quizQuestions", localField: "question" } },
      { $set: { lessonData: { $arrayElemAt: ["$lessonData", 0] }, questionData: { $arrayElemAt: ["$questionData", 0] } } },
      { $project: { _id: 0, answer: 1, answeredAt: 1, lessonTitle: "$lessonData.title", question: "$questionData.question", score: 1, status: 1 } },
    ]).exec()
  }

  private async getFollowUps(cohortIds: Types.ObjectId[], studentId: Types.ObjectId) {
    const sessions = await this.followUpSessionModel
      .find({ cohort: { $in: cohortIds }, deletedAt: { $exists: false } } as Record<string, unknown>)
      .select("title scheduledAt endAt status meetingLink replayAvailable")
      .sort({ scheduledAt: -1 })
      .limit(10)
      .lean()
      .exec()

    const sessionIds = sessions.map((session) => session._id as Types.ObjectId)
    const attendanceRows = sessionIds.length === 0
      ? []
      : await this.attendanceRecordModel
          .find({ followUpSession: { $in: sessionIds }, student: studentId } as Record<string, unknown>)
          .select("followUpSession markedAt status")
          .lean()
          .exec()
    const attendanceBySession = new Map(attendanceRows.map((row) => [String(row.followUpSession), row]))

    return sessions.map((session) => {
      const attendance = attendanceBySession.get(String(session._id))

      return {
        ...session,
        attendance: attendance
          ? {
              markedAt: attendance.markedAt ?? null,
              status: attendance.status,
            }
          : null,
      }
    })
  }

  private async getAttendance(studentId: Types.ObjectId) {
    return this.attendanceRecordModel
      .find({ student: studentId } as Record<string, unknown>)
      .select("followUpSession markedAt status")
      .sort({ markedAt: -1 })
      .limit(10)
      .lean()
      .exec()
  }

  private async getWellbeingHistory(studentId: Types.ObjectId) {
    const rows = await this.wellbeingModel
      .find({ user: studentId } as Record<string, unknown>)
      .select("stressLevel weekKey createdAt responses")
      .sort({ createdAt: -1 })
      .limit(8)
      .lean()
      .exec()

    return rows.map((row) => ({
      _id: String(row._id),
      createdAt: row.createdAt,
      stressLevel: row.stressLevel,
      textResponses: this.mapWellbeingTextResponses(row.responses),
      weekKey: row.weekKey,
    }))
  }

  private mapWellbeingTextResponses(responses: unknown): WellbeingTextResponse[] {
    const entries = this.collectWellbeingTextEntries(responses)
    const seen = new Set<string>()

    return entries
      .filter((entry) => {
        if (seen.has(entry.id)) return false
        seen.add(entry.id)
        return true
      })
      .map((entry) => ({
        answer: entry.answer,
        id: entry.id,
        question: WELLBEING_TEXT_QUESTION_LABELS[entry.id] ?? this.humanizeWellbeingQuestionId(entry.id),
      }))
  }

  private collectWellbeingTextEntries(value: unknown, parentKey?: string): Array<{ answer: string; id: string }> {
    if (!value || typeof value !== "object") return []

    const result: Array<{ answer: string; id: string }> = []
    for (const [key, nestedValue] of Object.entries(value as Record<string, unknown>)) {
      const id = parentKey && key === "value" ? parentKey : key

      if (typeof nestedValue === "string" && nestedValue.trim().length > 0) {
        result.push({ answer: nestedValue.trim(), id })
        continue
      }

      if (nestedValue && typeof nestedValue === "object") {
        result.push(...this.collectWellbeingTextEntries(nestedValue, id))
      }
    }

    return result.filter((entry) => entry.id.startsWith("open_") || entry.answer.length > 12)
  }

  private humanizeWellbeingQuestionId(id: string) {
    return id
      .replace(/_/g, " ")
      .replace(/\w/g, (char) => char.toUpperCase())
  }


  private uniqueObjectIds(ids: Array<Types.ObjectId | undefined | null>) {
    return Array.from(new Set(ids.filter(Boolean).map((id) => String(id)))).map((id) => new Types.ObjectId(id))
  }

  private latestDate(first: Date | null, second: Date | null) {
    if (!first) return second
    if (!second) return first
    return first > second ? first : second
  }

  private stressEmoji(level: string | null) {
    if (level === "low") return "happy"
    if (level === "medium") return "neutral"
    if (level === "high") return "sad"
    if (level === "critical") return "alert"
    return "unknown"
  }
}


