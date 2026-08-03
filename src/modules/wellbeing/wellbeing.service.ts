import {
  BadRequestException,
  ConflictException,
  Injectable,
  InternalServerErrorException,
} from "@nestjs/common"
import { InjectModel } from "@nestjs/mongoose"
import { Model, Types } from "mongoose"
import { GamificationService } from "../gamification/gamification.service"

import {
  WellbeingAssessment,
  WellbeingAssessmentDocument,
} from "../../../database/mongodb/models/wellbeing-assessment"

type Questionnaire = {
  description?: string
  domains: Record<
    string,
    {
      questions: Array<Record<string, unknown> & { id: string; text: string; type: string }>
      source?: string
    }
  >
  title?: string
  version?: string
}

type WellbeingAnalysisResult = {
  burnout_result?: Record<string, unknown>
  nlp_result?: Record<string, unknown>
  recommendationMeta?: Record<string, unknown>
  recommendations?: unknown[] | { recommendations?: unknown[] } & Record<string, unknown>
  scoring_result?: Record<string, unknown>
  stress_result?: { stress_level?: string } & Record<string, unknown>
  student_id?: string
}

const DEFAULT_OPEN_DAY = 6 // Saturday, JavaScript convention: Sunday=0, Saturday=6
const DEFAULT_TIMEZONE = "Europe/Paris"

@Injectable()
export class WellbeingService {
  constructor(
    @InjectModel(WellbeingAssessment.name)
    private readonly assessmentModel: Model<WellbeingAssessmentDocument>,
    private readonly gamificationService: GamificationService,
  ) {}

  async getStatus(userId: string) {
    const userObjectId = this.toObjectId(userId)
    const [questionnaire, latestAssessment, submittedThisWeek] = await Promise.all([
      this.getQuestionnaire(),
      this.assessmentModel.findOne({ user: userObjectId }).sort({ createdAt: -1 }).lean(),
      this.assessmentModel
        .findOne({ user: userObjectId, weekKey: this.getWeekKey() })
        .lean(),
    ])

    const isOpen = this.isOpenToday()
    return {
      hasSubmittedThisWeek: Boolean(submittedThisWeek),
      isOpen,
      latestAssessment: latestAssessment ? this.mapAssessment(latestAssessment) : null,
      nextOpenLabel: isOpen ? "Disponible aujourd'hui" : "Disponible samedi",
      openDay: Number(process.env.WELLBEING_OPEN_DAY ?? DEFAULT_OPEN_DAY),
      questionnaire,
      timezone: process.env.WELLBEING_TIMEZONE ?? DEFAULT_TIMEZONE,
    }
  }

  async listMine(userId: string) {
    const userObjectId = this.toObjectId(userId)
    const rows = await this.assessmentModel
      .find({ user: userObjectId })
      .sort({ createdAt: -1 })
      .limit(20)
      .lean()
    return { items: rows.map((row) => this.mapAssessment(row)) }
  }

  async submitMine(userId: string, responses: Record<string, unknown>) {
    if (!this.isOpenToday()) {
      throw new BadRequestException("wellbeing_form_closed")
    }
    if (!responses || Object.keys(responses).length === 0) {
      throw new BadRequestException("responses_required")
    }

    const userObjectId = this.toObjectId(userId)
    const weekKey = this.getWeekKey()
    const existing = await this.assessmentModel.findOne({ user: userObjectId, weekKey }).lean()
    if (existing) {
      throw new ConflictException("wellbeing_already_submitted_this_week")
    }

    const analysisResult = this.normalizeAnalysisResult(await this.analyzeWithService(userId, responses))
    const stressLevel = analysisResult.stress_result?.stress_level ?? "unknown"

    const created = await this.assessmentModel.create({
      analysisResult,
      responses,
      source: "IA_Formulaire",
      stressLevel,
      user: userObjectId,
      weekKey,
    })

    void this.gamificationService.awardWellbeingSubmitted(userId, weekKey)

    return this.mapAssessment(created.toObject())
  }

  private async analyzeWithService(
    userId: string,
    responses: Record<string, unknown>,
  ): Promise<WellbeingAnalysisResult> {
    const errors: string[] = []
    for (const baseUrl of this.getServiceBaseUrls()) {
      const controller = new AbortController()
      const timeout = setTimeout(() => controller.abort(), 60_000)

      try {
        const response = await fetch(`${baseUrl}/analyze`, {
          body: JSON.stringify({ responses, student_id: userId }),
          headers: { "Content-Type": "application/json" },
          method: "POST",
          signal: controller.signal,
        })

        if (!response.ok) {
          throw new Error(`Wellbeing service failed: HTTP ${response.status}`)
        }
        return (await response.json()) as WellbeingAnalysisResult
      } catch (error) {
        errors.push(`${baseUrl}: ${error instanceof Error ? error.message : String(error)}`)
      } finally {
        clearTimeout(timeout)
      }
    }

    throw new InternalServerErrorException({
      cause: errors.join(" | "),
      code: "wellbeing_service_unavailable",
    })
  }

  private async getQuestionnaire(): Promise<Questionnaire> {
    const errors: string[] = []
    for (const baseUrl of this.getServiceBaseUrls()) {
      try {
        const response = await fetch(`${baseUrl}/questionnaire`)
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`)
        }
        return (await response.json()) as Questionnaire
      } catch (error) {
        errors.push(`${baseUrl}: ${error instanceof Error ? error.message : String(error)}`)
      }
    }
    throw new InternalServerErrorException({
      cause: errors.join(" | "),
      code: "wellbeing_questionnaire_unavailable",
    })
  }

  private getServiceBaseUrls() {
    const configured = process.env.WELLBEING_SERVICE_URL ?? "http://localhost:8011"
    const urls = [configured]
    if (configured.includes("localhost") || configured.includes("127.0.0.1")) {
      urls.push("http://host.docker.internal:8011")
    }
    return [...new Set(urls)]
  }

  private getParisDay(date = new Date()) {
    const timezone = process.env.WELLBEING_TIMEZONE ?? DEFAULT_TIMEZONE
    const weekday = new Intl.DateTimeFormat("en-US", {
      timeZone: timezone,
      weekday: "short",
    }).format(date)
    return { Fri: 5, Mon: 1, Sat: 6, Sun: 0, Thu: 4, Tue: 2, Wed: 3 }[weekday] ?? date.getUTCDay()
  }

  private getWeekKey(date = new Date()) {
    const timezone = process.env.WELLBEING_TIMEZONE ?? DEFAULT_TIMEZONE
    const parts = new Intl.DateTimeFormat("en-CA", {
      day: "2-digit",
      month: "2-digit",
      timeZone: timezone,
      year: "numeric",
    }).formatToParts(date)
    const year = Number(parts.find((p) => p.type === "year")?.value ?? date.getUTCFullYear())
    const month = Number(parts.find((p) => p.type === "month")?.value ?? date.getUTCMonth() + 1)
    const day = Number(parts.find((p) => p.type === "day")?.value ?? date.getUTCDate())
    const localNoon = new Date(Date.UTC(year, month - 1, day, 12))
    const weekStart = new Date(localNoon)
    const dayIndex = this.getParisDay(date)
    const delta = dayIndex === 0 ? 6 : dayIndex - 1
    weekStart.setUTCDate(localNoon.getUTCDate() - delta)
    return weekStart.toISOString().slice(0, 10)
  }

  private isOpenToday() {
    const openDay = Number(process.env.WELLBEING_OPEN_DAY ?? DEFAULT_OPEN_DAY)
    return this.getParisDay() === openDay
  }

  private normalizeAnalysisResult(result: WellbeingAnalysisResult): WellbeingAnalysisResult {
    const rawRecommendations = result.recommendations
    if (Array.isArray(rawRecommendations)) {
      return result
    }

    if (
      rawRecommendations &&
      typeof rawRecommendations === "object" &&
      Array.isArray((rawRecommendations as { recommendations?: unknown[] }).recommendations)
    ) {
      const { recommendations, ...recommendationMeta } = rawRecommendations as {
        recommendations: unknown[]
      } & Record<string, unknown>
      return {
        ...result,
        recommendationMeta,
        recommendations,
      }
    }

    return { ...result, recommendations: [] }
  }

  private mapAssessment(row: any) {
    return {
      assessmentId: String(row._id),
      analysisResult: this.normalizeAnalysisResult(row.analysisResult ?? {}),
      createdAt: row.createdAt,
      responses: row.responses,
      source: row.source,
      stressLevel: row.stressLevel,
      weekKey: row.weekKey,
    }
  }

  private toObjectId(userId: string) {
    if (!Types.ObjectId.isValid(userId)) {
      throw new BadRequestException("invalid_user_id")
    }
    return new Types.ObjectId(userId)
  }
}
