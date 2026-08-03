import { ForbiddenException, Injectable, NotFoundException } from "@nestjs/common"
import { InjectModel } from "@nestjs/mongoose"
import { Model, Types } from "mongoose"

import { CohortInstructor } from "../../../database/mongodb/models/cohort-instructor"
import { Enrollment } from "../../../database/mongodb/models/enrollment"
import { Lesson } from "../../../database/mongodb/models/lesson"
import { LessonProgress } from "../../../database/mongodb/models/lesson-progress"
import { Module as CourseModule } from "../../../database/mongodb/models/module"
import { QuizAnswer } from "../../../database/mongodb/models/quiz-answer"
import { QuizQuestion } from "../../../database/mongodb/models/quiz-question"
import {
  QuizRevisionRecommendation,
  RecommendationPriority,
} from "../../../database/mongodb/models/quiz-revision-recommendation"

type Candidate = {
  attemptCount: number
  concepts: string[]
  courseId: string
  daysSinceLastWrongAnswer: number
  lessonId: string
  lessonProgressRate: number
  lessonTitle: string
  questionDifficulty: number
  sourceQuestionIds: string[]
  wrongAnswersCount: number
}

type MlPrediction = {
  confidence: number
  lessonId: string
  priority: RecommendationPriority
  source?: string
}

const CONCEPT_KEYWORDS: Record<string, string[]> = {
  "css.flexbox": ["flexbox", "display flex", "justify-content", "align-items"],
  "css.grid": ["grid", "css grid", "columns", "rows"],
  "python.conditions": ["if", "else", "elif", "condition", "conditionnelle", "vrai ou faux", "booleen", "boolean"],
  "python.functions": ["fonction", "function", "def", "return"],
  "python.input_output": ["input", "print", "entree", "sortie", "terminal"],
  "python.language_basics": ["python", "langage", "interprete", "interpreter", "programmation", "script"],
  "python.loops": ["boucle", "for", "while", "iteration"],
  "python.syntax_indentation": ["syntaxe", "indentation", "indenter", "bloc", "tabulation"],
  "python.variables": ["variable", "variables", "affectation", "valeur", "type"],
  "web.html": ["html", "balise", "tag", "dom"],
  "web.javascript": ["javascript", "js", "typescript"],
  "ux.ui": ["ux", "ui", "ui/ux", "ux/ui", "interface utilisateur", "experience utilisateur", "parcours utilisateur", "wireframe"],
}

const CONCEPT_LABELS: Record<string, string> = {
  "css.flexbox": "mise en page Flexbox",
  "css.grid": "mise en page CSS Grid",
  "general.revision": "notion a consolider",
  "python.conditions": "conditions Python",
  "python.functions": "fonctions Python",
  "python.input_output": "entrees et sorties Python",
  "python.language_basics": "bases du langage Python",
  "python.loops": "boucles Python",
  "python.syntax_indentation": "syntaxe et indentation Python",
  "python.variables": "variables Python",
  "web.html": "structure HTML",
  "web.javascript": "JavaScript",
  "ux.ui": "bases UX/UI",
}

@Injectable()
export class LearningRecommendationsService {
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
    @InjectModel(QuizQuestion.name)
    private readonly quizQuestionModel: Model<QuizQuestion>,
    @InjectModel(QuizRevisionRecommendation.name)
    private readonly recommendationModel: Model<QuizRevisionRecommendation>,
  ) {}

  async refreshAfterQuizAnswer(studentId: string) {
    if (!Types.ObjectId.isValid(studentId)) return
    const candidates = await this.buildCandidates(new Types.ObjectId(studentId))
    await this.persistCandidates(new Types.ObjectId(studentId), candidates)
  }

  async listForStudent(studentId: string) {
    if (!Types.ObjectId.isValid(studentId)) throw new NotFoundException({ code: "student_not_found" })
    const studentObjectId = new Types.ObjectId(studentId)
    let items = await this.findActiveRecommendations(studentObjectId)

    if (items.length === 0) {
      await this.refreshAfterQuizAnswer(studentId)
      items = await this.findActiveRecommendations(studentObjectId)
    }

    return { items }
  }

  async listForInstructorStudent(instructorId: string, studentId: string) {
    if (!Types.ObjectId.isValid(instructorId) || !Types.ObjectId.isValid(studentId)) {
      throw new NotFoundException({ code: "student_not_found" })
    }
    const cohortIds = await this.getInstructorCohortIds(new Types.ObjectId(instructorId))
    const allowed = await this.enrollmentModel.exists({
      cohort: { $in: cohortIds },
      deletedAt: { $exists: false },
      student: new Types.ObjectId(studentId),
    } as Record<string, unknown>)
    if (!allowed) throw new ForbiddenException({ code: "resource_access_forbidden" })
    return this.listForStudent(studentId)
  }

  private async findActiveRecommendations(studentId: Types.ObjectId) {
    const priorityRank: Record<RecommendationPriority, number> = { high: 0, medium: 1, low: 2 }
    const items = await this.recommendationModel
      .find({ active: true, student: studentId } as Record<string, unknown>)
      .sort({ confidence: -1, updatedAt: -1 })
      .limit(12)
      .lean()
      .exec()
    return items
      .map((item) => this.toDto(item))
      .sort((a, b) => (priorityRank[a.priority] ?? 3) - (priorityRank[b.priority] ?? 3) || b.confidence - a.confidence)
      .slice(0, 8)
  }

  private async buildCandidates(studentId: Types.ObjectId): Promise<Candidate[]> {
    const wrongRows = await this.quizAnswerModel.aggregate([
      { $match: { status: { $ne: "correct" }, student: studentId } },
      { $sort: { answeredAt: -1, updatedAt: -1 } },
      { $limit: 80 },
      { $lookup: { as: "questionData", foreignField: "_id", from: "quizQuestions", localField: "question" } },
      { $lookup: { as: "lessonData", foreignField: "_id", from: "lessons", localField: "lesson" } },
      { $set: { lessonData: { $arrayElemAt: ["$lessonData", 0] }, questionData: { $arrayElemAt: ["$questionData", 0] } } },
      { $match: { "lessonData.deletedAt": { $exists: false } } },
      { $lookup: { as: "moduleData", foreignField: "_id", from: "modules", localField: "lessonData.module" } },
      { $set: { moduleData: { $arrayElemAt: ["$moduleData", 0] } } },
      {
        $project: {
          answeredAt: 1,
          courseId: "$course",
          lessonId: "$lesson",
          lessonTitle: "$lessonData.title",
          questionId: "$question",
          questionScore: "$questionData.score",
          questionOptions: "$questionData.options",
          questionText: "$questionData.question",
        },
      },
    ]).exec()

    if (wrongRows.length === 0) return []

    const lessonIds = Array.from(new Set(wrongRows.map((row) => String(row.lessonId))))
    const [attemptCounts, progressRows] = await Promise.all([
      this.quizAnswerModel.aggregate([
        { $match: { lesson: { $in: lessonIds.map((id) => new Types.ObjectId(id)) }, student: studentId } },
        { $group: { _id: "$lesson", count: { $sum: 1 } } },
      ]).exec(),
      this.lessonProgressModel
        .find({ lesson: { $in: lessonIds.map((id) => new Types.ObjectId(id)) }, student: studentId } as Record<string, unknown>)
        .select("lesson completedQuestionsCount score status")
        .lean()
        .exec(),
    ])

    const attemptsByLesson = new Map(attemptCounts.map((item) => [String(item._id), Number(item.count ?? 0)]))
    const progressByLesson = new Map(progressRows.map((item) => [String(item.lesson), item]))
    const grouped = new Map<string, Candidate>()
    const now = Date.now()

    for (const row of wrongRows) {
      const lessonId = String(row.lessonId)
      const questionId = String(row.questionId)
      const questionOptions = Array.isArray(row.questionOptions) ? row.questionOptions.join(" ") : ""
      const text = `${row.lessonTitle ?? ""} ${row.questionText ?? ""} ${questionOptions}`
      const concepts = this.inferConcepts(text)
      const existing = grouped.get(lessonId)
      const progress = progressByLesson.get(lessonId)
      const attemptCount = attemptsByLesson.get(lessonId) ?? 1
      const lessonProgressRate = attemptCount > 0 ? Math.min(1, Number(progress?.score ?? 0) / attemptCount) : 0
      const daysSinceLastWrongAnswer = Math.max(0, Math.round((now - new Date(row.answeredAt ?? Date.now()).getTime()) / 86_400_000))

      if (!existing) {
        grouped.set(lessonId, {
          attemptCount,
          concepts,
          courseId: String(row.courseId),
          daysSinceLastWrongAnswer,
          lessonId,
          lessonProgressRate,
          lessonTitle: String(row.lessonTitle ?? "Lecon a reviser"),
          questionDifficulty: Number(row.questionScore ?? 1),
          sourceQuestionIds: [questionId],
          wrongAnswersCount: 1,
        })
        continue
      }

      existing.wrongAnswersCount += 1
      existing.questionDifficulty = Math.max(existing.questionDifficulty, Number(row.questionScore ?? 1))
      existing.daysSinceLastWrongAnswer = Math.min(existing.daysSinceLastWrongAnswer, daysSinceLastWrongAnswer)
      if (!existing.sourceQuestionIds.includes(questionId)) existing.sourceQuestionIds.push(questionId)
      existing.concepts = Array.from(new Set([...existing.concepts, ...concepts]))
    }

    return Array.from(grouped.values()).slice(0, 8)
  }

  private async persistCandidates(studentId: Types.ObjectId, candidates: Candidate[]) {
    if (candidates.length === 0) {
      await this.recommendationModel.updateMany({ student: studentId } as Record<string, unknown>, { active: false })
      return
    }

    const predictions = await this.predictWithMl(candidates)
    const predictionByLesson = new Map(predictions.map((item) => [item.lessonId, item]))
    const activeLessonIds = candidates.map((candidate) => new Types.ObjectId(candidate.lessonId))

    await Promise.all(candidates.map((candidate) => {
      const prediction = predictionByLesson.get(candidate.lessonId) ?? this.heuristicPrediction(candidate)
      return this.recommendationModel.findOneAndUpdate(
        { lesson: new Types.ObjectId(candidate.lessonId), student: studentId } as Record<string, unknown>,
        {
          active: true,
          confidence: prediction.confidence,
          concepts: candidate.concepts,
          course: new Types.ObjectId(candidate.courseId),
          lesson: new Types.ObjectId(candidate.lessonId),
          lessonTitle: candidate.lessonTitle,
          priority: prediction.priority,
          reason: this.buildReason(candidate, prediction.priority),
          source: prediction.source ?? "heuristic",
          sourceQuestionIds: candidate.sourceQuestionIds.map((id) => new Types.ObjectId(id)),
          student: studentId,
          updatedAt: new Date(),
          wrongAnswersCount: candidate.wrongAnswersCount,
        },
        { new: true, upsert: true },
      ).exec()
    }))

    await this.recommendationModel.updateMany(
      { lesson: { $nin: activeLessonIds }, student: studentId } as Record<string, unknown>,
      { active: false },
    ).exec()
  }

  private async predictWithMl(candidates: Candidate[]): Promise<MlPrediction[]> {
    const baseUrl = process.env.ML_SERVICE_URL ?? "http://localhost:8010"
    const urls = [baseUrl]
    if (baseUrl.includes("localhost") || baseUrl.includes("127.0.0.1")) urls.push("http://host.docker.internal:8010")

    for (const url of [...new Set(urls)]) {
      const controller = new AbortController()
      const timeout = setTimeout(() => controller.abort(), 3500)
      try {
        const response = await fetch(`${url}/recommendations/predict`, {
          body: JSON.stringify({ candidates }),
          headers: { "Content-Type": "application/json" },
          method: "POST",
          signal: controller.signal,
        })
        if (!response.ok) throw new Error(`HTTP ${response.status}`)
        const payload = await response.json() as { recommendations?: MlPrediction[] }
        return payload.recommendations ?? []
      } catch {
        // Keep quiz submission functional when the ML service is not available.
      } finally {
        clearTimeout(timeout)
      }
    }

    return candidates.map((candidate) => this.heuristicPrediction(candidate))
  }

  private heuristicPrediction(candidate: Candidate): MlPrediction {
    const pressure = candidate.wrongAnswersCount * 0.34 + candidate.questionDifficulty * 0.16 + (1 - candidate.lessonProgressRate) * 0.22
    const priority: RecommendationPriority = pressure >= 0.85 ? "high" : pressure >= 0.48 ? "medium" : "low"
    return { confidence: Math.min(0.93, Math.max(0.55, pressure)), lessonId: candidate.lessonId, priority, source: "heuristic-fallback" }
  }

  private buildReason(candidate: Candidate, priority: RecommendationPriority) {
    return this.formatReason(candidate.concepts, priority, candidate.wrongAnswersCount)
  }

  private formatReason(concepts: string[], priority: RecommendationPriority, wrongAnswersCount: number) {
    const labels = concepts
      .map((concept) => CONCEPT_LABELS[concept] ?? concept)
      .filter((label) => label !== CONCEPT_LABELS["general.revision"])
    const conceptText = labels.length > 0 ? labels.join(", ") : CONCEPT_LABELS["general.revision"]
    const mistakes = wrongAnswersCount === 1 ? "1 erreur" : `${wrongAnswersCount} erreurs`
    const urgency = priority === "high" ? "Priorite haute" : priority === "medium" ? "Priorite moyenne" : "Revision ciblee"
    return `${urgency}: ${mistakes} liee(s) a ${conceptText}. Relis le passage cible, refais un exemple court, puis repasse le quiz pour verifier la notion.`
  }

  private inferConcepts(text: string) {
    const normalized = this.normalizeConceptText(text)
    let concepts = Object.entries(CONCEPT_KEYWORDS)
      .filter(([, keywords]) => keywords.some((keyword) => this.keywordMatches(normalized, this.normalizeConceptText(keyword))))
      .map(([concept]) => concept)

    if (normalized.includes("python") && !concepts.some((concept) => concept.startsWith("python."))) {
      concepts = ["python.language_basics", ...concepts]
    }

    if (concepts.includes("ux.ui") && !this.hasExplicitUxSignal(normalized)) {
      concepts = concepts.filter((concept) => concept !== "ux.ui")
    }

    return concepts.length > 0 ? Array.from(new Set(concepts)) : ["general.revision"]
  }

  private hasExplicitUxSignal(normalizedText: string) {
    return ["ux", "ui", "ux/ui", "ui/ux", "interface utilisateur", "experience utilisateur", "parcours utilisateur", "wireframe"]
      .some((keyword) => this.keywordMatches(normalizedText, keyword))
  }

  private keywordMatches(normalizedText: string, normalizedKeyword: string) {
    if (normalizedKeyword.length <= 3 && /^[a-z0-9]+$/.test(normalizedKeyword)) {
      return new RegExp(`(^|[^a-z0-9])${normalizedKeyword}([^a-z0-9]|$)`).test(normalizedText)
    }
    return normalizedText.includes(normalizedKeyword)
  }

  private normalizeConceptText(text: string) {
    return text
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
  }

  private normalizeStoredConcepts(concepts: string[], lessonTitle: string) {
    const normalizedTitle = this.normalizeConceptText(lessonTitle)
    let next = Array.from(new Set(concepts.length > 0 ? concepts : ["general.revision"]))

    if (normalizedTitle.includes("python")) {
      next = next.filter((concept) => concept !== "ux.ui")
      if (!next.some((concept) => concept.startsWith("python."))) next = ["python.language_basics", ...next]
    }

    return next.length > 0 ? next : ["general.revision"]
  }

  private async getInstructorCohortIds(instructorId: Types.ObjectId) {
    const rows = await this.cohortInstructorModel
      .find({ deletedAt: { $exists: false }, instructor: instructorId } as Record<string, unknown>)
      .select("cohort")
      .lean()
      .exec()
    return rows.map((row) => row.cohort as unknown as Types.ObjectId).filter(Boolean)
  }

  private toDto(item: any) {
    const priority = (item.priority ?? "medium") as RecommendationPriority
    const wrongAnswersCount = Number(item.wrongAnswersCount ?? 0)
    const lessonTitle = item.lessonTitle ?? "Lecon a reviser"
    const concepts = this.normalizeStoredConcepts(item.concepts ?? [], lessonTitle)

    return {
      confidence: Number(item.confidence ?? 0),
      conceptLabels: concepts.map((concept: string) => CONCEPT_LABELS[concept] ?? concept),
      concepts,
      courseId: String(item.course),
      lessonId: String(item.lesson),
      lessonTitle,
      priority,
      reason: this.formatReason(concepts, priority, wrongAnswersCount),
      source: item.source,
      updatedAt: item.updatedAt,
      wrongAnswersCount,
    }
  }
}


