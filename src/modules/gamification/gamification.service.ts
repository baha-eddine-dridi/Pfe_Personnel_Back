import { Injectable, Logger } from "@nestjs/common"
import { InjectModel } from "@nestjs/mongoose"
import { Model, Types } from "mongoose"

import { Course } from "../../../database/mongodb/models/course"
import { GamificationEvent, GamificationEventDocument, GamificationEventType } from "../../../database/mongodb/models/gamification-event"
import { GamificationBadgeCode, GamificationProfile, GamificationProfileDocument } from "../../../database/mongodb/models/gamification-profile"
import { Lesson } from "../../../database/mongodb/models/lesson"
import { LessonProgress } from "../../../database/mongodb/models/lesson-progress"
import { Module as CourseModule } from "../../../database/mongodb/models/module"
import { ModuleProgress } from "../../../database/mongodb/models/module-progress"
import { QuizAnswer } from "../../../database/mongodb/models/quiz-answer"
import { WellbeingAssessment } from "../../../database/mongodb/models/wellbeing-assessment"

const BADGES: Record<GamificationBadgeCode, { color: string; description: string; icon: string; name: string }> = {
  python_basics: { color: "violet", description: "Un module Python termine.", icon: "PY", name: "Python Basics" },
  quiz_master: { color: "gold", description: "5 quiz reussis.", icon: "QM", name: "Quiz Master" },
  starter: { color: "pink", description: "Premiere lecon terminee.", icon: "ST", name: "Starter" },
  wellbeing_aware: { color: "silver", description: "Formulaire bien-etre rempli plusieurs semaines.", icon: "WB", name: "Wellbeing Aware" },
}

const XP = {
  lessonCompleted: 20,
  quizPassed: 50,
  wellbeingSubmitted: 10,
  badgeUnlocked: 100,
}

type AwardInput = {
  courseId?: string
  lessonId?: string
  moduleId?: string
  note?: string
  referenceKey: string
  studentId: string
  type: GamificationEventType
  xp: number
}

@Injectable()
export class GamificationService {
  private readonly logger = new Logger(GamificationService.name)

  constructor(
    @InjectModel(GamificationEvent.name)
    private readonly eventModel: Model<GamificationEventDocument>,
    @InjectModel(GamificationProfile.name)
    private readonly profileModel: Model<GamificationProfileDocument>,
    @InjectModel(LessonProgress.name)
    private readonly lessonProgressModel: Model<LessonProgress>,
    @InjectModel(QuizAnswer.name)
    private readonly quizAnswerModel: Model<QuizAnswer>,
    @InjectModel(WellbeingAssessment.name)
    private readonly wellbeingModel: Model<WellbeingAssessment>,
    @InjectModel(ModuleProgress.name)
    private readonly moduleProgressModel: Model<ModuleProgress>,
    @InjectModel(Lesson.name)
    private readonly lessonModel: Model<Lesson>,
    @InjectModel(CourseModule.name)
    private readonly moduleModel: Model<CourseModule>,
    @InjectModel(Course.name)
    private readonly courseModel: Model<Course>,
  ) {}

  async awardLessonCompleted(studentId: string, lessonId: string) {
    const lesson = await this.lessonModel.findById(lessonId).select("module").lean()
    const moduleId = lesson?.module ? String(lesson.module) : undefined
    const moduleDoc = moduleId ? await this.moduleModel.findById(moduleId).select("course").lean() : null
    const courseId = moduleDoc?.course ? String(moduleDoc.course) : undefined

    await this.award({
      courseId,
      lessonId,
      moduleId,
      note: "Lecon terminee",
      referenceKey: `lesson:${lessonId}`,
      studentId,
      type: "lesson_completed",
      xp: XP.lessonCompleted,
    })
    await this.syncBadges(studentId)
  }

  async awardQuizPassed(studentId: string, lessonId: string, questionId: string, isCorrect: boolean) {
    if (!isCorrect) return
    const lesson = await this.lessonModel.findById(lessonId).select("module").lean()
    const moduleId = lesson?.module ? String(lesson.module) : undefined
    const moduleDoc = moduleId ? await this.moduleModel.findById(moduleId).select("course").lean() : null
    await this.award({
      courseId: moduleDoc?.course ? String(moduleDoc.course) : undefined,
      lessonId,
      moduleId,
      note: "Quiz reussi",
      referenceKey: `quiz:${questionId}`,
      studentId,
      type: "quiz_passed",
      xp: XP.quizPassed,
    })
    await this.syncBadges(studentId)
  }

  async awardWellbeingSubmitted(studentId: string, weekKey: string) {
    await this.award({
      note: "Formulaire bien-etre hebdomadaire",
      referenceKey: `wellbeing:${weekKey}`,
      studentId,
      type: "wellbeing_submitted",
      xp: XP.wellbeingSubmitted,
    })
    await this.syncBadges(studentId)
  }

  async getStudentOverview(studentId: string) {
    const profile = await this.ensureProfile(studentId)
    const events = await this.eventModel
      .find({ student: this.id(studentId) } as Record<string, unknown>)
      .sort({ createdAt: -1 })
      .limit(20)
      .lean()

    return {
      badges: (profile.badges ?? []).map((code) => ({ code, ...BADGES[code] })).filter((item) => item.name),
      events: events.map((event) => ({
        createdAt: event.createdAt,
        note: event.note,
        referenceKey: event.referenceKey,
        type: event.type,
        xp: event.xp,
      })),
      level: profile.level,
      nextLevelXp: this.nextLevelXp(profile.level),
      streakDays: profile.streakDays,
      totalXp: profile.totalXp,
      xpInCurrentLevel: this.xpInCurrentLevel(profile.totalXp, profile.level),
    }
  }

  async getInstructorGamificationStats(studentIds: string[]) {
    const ids = studentIds.filter((id) => Types.ObjectId.isValid(id)).map((id) => this.id(id))
    if (ids.length === 0) return new Map<string, { badgesCount: number; level: number; totalXp: number }>()
    const profiles = await this.profileModel.find({ student: { $in: ids } } as Record<string, unknown>).lean()
    return new Map(profiles.map((profile) => [String(profile.student), {
      badgesCount: profile.badges?.length ?? 0,
      level: profile.level ?? 1,
      totalXp: profile.totalXp ?? 0,
    }]))
  }

  private async award(input: AwardInput) {
    if (!Types.ObjectId.isValid(input.studentId)) return
    try {
      const created = await this.eventModel.create({
        course: input.courseId && Types.ObjectId.isValid(input.courseId) ? this.id(input.courseId) : undefined,
        lesson: input.lessonId && Types.ObjectId.isValid(input.lessonId) ? this.id(input.lessonId) : undefined,
        module: input.moduleId && Types.ObjectId.isValid(input.moduleId) ? this.id(input.moduleId) : undefined,
        note: input.note,
        referenceKey: input.referenceKey,
        student: this.id(input.studentId),
        type: input.type,
        xp: input.xp,
      } as unknown as GamificationEvent)
      if (!created) return
      await this.incrementProfile(input.studentId, input.xp)
    } catch (error: unknown) {
      const err = error as { code?: number; message?: string }
      if (err.code === 11000) return
      this.logger.warn(`Gamification award skipped: ${err.message ?? String(error)}`)
    }
  }

  private async incrementProfile(studentId: string, xp: number) {
    const filter = { student: this.id(studentId) } as Record<string, unknown>
    await this.profileModel.updateOne(filter, { $inc: { totalXp: xp }, $setOnInsert: { badges: [], level: 1, streakDays: 0 } }, { upsert: true })
    const profile = await this.profileModel.findOne(filter).select("_id level totalXp").lean().exec()
    if (!profile) return
    const level = this.levelFromXp(profile.totalXp)
    if (level !== profile.level) {
      await this.profileModel.updateOne({ _id: profile._id } as Record<string, unknown>, { $set: { level } })
    }
  }

  private async syncBadges(studentId: string) {
    const student = this.id(studentId)
    const [completedLessons, correctQuizzes, wellbeingWeeks, completedPythonModules, profile] = await Promise.all([
      this.lessonProgressModel.countDocuments({ status: "completed", student } as Record<string, unknown>),
      this.quizAnswerModel.countDocuments({ status: "correct", student } as Record<string, unknown>),
      this.wellbeingModel.distinct("weekKey", { user: student } as Record<string, unknown>),
      this.countCompletedPythonModules(student),
      this.ensureProfile(studentId),
    ])

    const earned = new Set<GamificationBadgeCode>(profile.badges ?? [])
    if (completedLessons >= 1) earned.add("starter")
    if (correctQuizzes >= 5) earned.add("quiz_master")
    if (wellbeingWeeks.length >= 3) earned.add("wellbeing_aware")
    if (completedPythonModules >= 1) earned.add("python_basics")

    const previous = new Set(profile.badges ?? [])
    const nextBadges = Array.from(earned)
    await this.profileModel.updateOne({ student } as Record<string, unknown>, { $set: { badges: nextBadges, level: this.levelFromXp(profile.totalXp) } })

    for (const badge of nextBadges) {
      if (!previous.has(badge)) {
        await this.award({
          note: `Badge debloque: ${BADGES[badge].name}`,
          referenceKey: `badge:${badge}`,
          studentId,
          type: "badge_unlocked",
          xp: XP.badgeUnlocked,
        })
      }
    }
  }

  private async countCompletedPythonModules(student: Types.ObjectId) {
    const rows = await this.moduleProgressModel.aggregate([
      { $match: { status: "completed", student } },
      { $lookup: { as: "courseData", foreignField: "_id", from: "courses", localField: "course" } },
      { $set: { courseData: { $arrayElemAt: ["$courseData", 0] } } },
      { $match: { "courseData.title": /python/i } },
      { $count: "count" },
    ]).exec()
    return Number(rows[0]?.count ?? 0)
  }

  private async ensureProfile(studentId: string) {
    const filter = { student: this.id(studentId) } as Record<string, unknown>
    await this.profileModel.updateOne(filter, { $setOnInsert: { badges: [], level: 1, streakDays: 0, totalXp: 0 } }, { upsert: true })
    const profile = await this.profileModel.findOne(filter).lean().exec()
    if (!profile) throw new Error("gamification_profile_not_created")
    return profile
  }

  private id(value: string) {
    return new Types.ObjectId(value)
  }

  private levelFromXp(totalXp: number) {
    return Math.max(1, Math.floor(totalXp / 500) + 1)
  }

  private nextLevelXp(level: number) {
    return level * 500
  }

  private xpInCurrentLevel(totalXp: number, level: number) {
    return Math.max(0, totalXp - ((level - 1) * 500))
  }
}




