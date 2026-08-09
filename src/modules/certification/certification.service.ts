import { existsSync } from "node:fs"
import { readFile } from "node:fs/promises"
import * as path from "node:path"

import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common"
import { InjectModel } from "@nestjs/mongoose"
import { Model, Types } from "mongoose"
import { PDFDocument, type PDFFont, type PDFPage, rgb, type RGB, StandardFonts } from "pdf-lib"

import { AttendanceRecord } from "../../../database/mongodb/models/attendance-record"
import { CertificationReview } from "../../../database/mongodb/models/certification-review"
import { CohortInstructor } from "../../../database/mongodb/models/cohort-instructor"
import { Cohort } from "../../../database/mongodb/models/cohort"
import { Course } from "../../../database/mongodb/models/course"
import { Enrollment } from "../../../database/mongodb/models/enrollment"
import { FollowUpSession } from "../../../database/mongodb/models/follow-up-session"
import { Lesson } from "../../../database/mongodb/models/lesson"
import { LessonProgress } from "../../../database/mongodb/models/lesson-progress"
import { Module as CourseModule } from "../../../database/mongodb/models/module"
import { QuizAnswer } from "../../../database/mongodb/models/quiz-answer"
import { QuizQuestion } from "../../../database/mongodb/models/quiz-question"
import { Subscription } from "../../../database/mongodb/models/subscription"
import { User } from "../../../database/mongodb/models/user"
import { AzureEmailService } from "../email/azure-email.service"

type Eligibility = {
  eligible: boolean
  reasons: string[]
  courseId: string
  courseTitle: string
  cohortId: string | null
  progress: {
    completedLessons: number
    progressRate: number
    totalLessons: number
  }
  quiz: {
    answeredMandatoryQuestions: number
    mandatoryQuestions: number
    completed: boolean
  }
  followUp: {
    completedSessions: number
    required: boolean
    totalSessions: number
    validated: boolean
  }
}

type ReviewView = {
  certificateNumber?: string
  cohortId: string | null
  courseId: string
  courseTitle: string
  createdAt: Date | null
  issuedAt?: Date
  prerequisites?: Record<string, unknown>
  requestedAt: Date | null
  reviewId: string
  reviewedAt?: Date
  reviewNote?: string
  status: string
  studentId: string
}

const toId = (value: unknown) => String(value ?? "")


@Injectable()
export class CertificationService {
  constructor(
    @InjectModel(AttendanceRecord.name)
    private readonly attendanceModel: Model<AttendanceRecord>,
    @InjectModel(CertificationReview.name)
    private readonly reviewModel: Model<CertificationReview>,
    @InjectModel(Cohort.name)
    private readonly cohortModel: Model<Cohort>,
    @InjectModel(CohortInstructor.name)
    private readonly cohortInstructorModel: Model<CohortInstructor>,
    @InjectModel(Course.name)
    private readonly courseModel: Model<Course>,
    @InjectModel(CourseModule.name)
    private readonly moduleModel: Model<CourseModule>,
    @InjectModel(Enrollment.name)
    private readonly enrollmentModel: Model<Enrollment>,
    @InjectModel(FollowUpSession.name)
    private readonly followUpSessionModel: Model<FollowUpSession>,
    @InjectModel(Lesson.name)
    private readonly lessonModel: Model<Lesson>,
    @InjectModel(LessonProgress.name)
    private readonly lessonProgressModel: Model<LessonProgress>,
    @InjectModel(QuizAnswer.name)
    private readonly quizAnswerModel: Model<QuizAnswer>,
    @InjectModel(QuizQuestion.name)
    private readonly quizQuestionModel: Model<QuizQuestion>,
    @InjectModel(Subscription.name)
    private readonly subscriptionModel: Model<Subscription>,
    @InjectModel(User.name)
    private readonly userModel: Model<User>,
    private readonly emailService: AzureEmailService,
  ) {}

  async approveReview(instructorId: string, reviewId: string, note?: string) {
    const instructorObjectId = this.ensureObjectId(instructorId, "instructor_not_found")
    const reviewObjectId = this.ensureObjectId(reviewId, "certification_review_not_found")
    const review = await this.reviewModel.findOne({ _id: reviewObjectId, deletedAt: { $exists: false } } as Record<string, unknown>).exec()
    if (!review) throw new NotFoundException({ code: "certification_review_not_found" })

    await this.assertInstructorCanReview(instructorObjectId, review)
    const now = new Date()
    review.status = "approved"
    review.reviewNote = note?.trim() || undefined
    review.reviewedAt = now
    review.reviewedBy = instructorObjectId as any
    review.issuedAt = review.issuedAt ?? now
    review.certificateNumber = review.certificateNumber ?? this.makeCertificateNumber(review)
    await review.save()

    void this.notifyStudentApproved(review).catch(() => undefined)
    return this.toReviewView(review)
  }

  async generateCertificatePdf(userId: string, role: string, reviewId: string) {
    const userObjectId = this.ensureObjectId(userId, "user_not_found")
    const reviewObjectId = this.ensureObjectId(reviewId, "certification_review_not_found")
    const review = await this.reviewModel
      .findOne({ _id: reviewObjectId, deletedAt: { $exists: false } } as Record<string, unknown>)
      .lean()
      .exec()
    if (!review) throw new NotFoundException({ code: "certification_review_not_found" })
    if (review.status !== "approved") throw new ForbiddenException({ code: "certificate_not_approved" })
    if (role === "student" && String(review.student) !== String(userObjectId)) {
      throw new ForbiddenException({ code: "resource_access_forbidden" })
    }

    const [student, course] = await Promise.all([
      this.userModel.findById(review.student).select("fullName email").lean().exec(),
      this.courseModel.findById(review.course).select("title").lean().exec(),
    ])
    const studentName = String((student as any)?.fullName ?? "Etudiant Opus Lab")
    const courseTitle = String((course as any)?.title ?? "Cours Opus Lab")
    const issuedAt = review.issuedAt ? new Date(review.issuedAt) : new Date()
    const certificateNumber = String(review.certificateNumber ?? this.makeCertificateNumber(review as any))
    return {
      buffer: await this.buildPdf({ certificateNumber, courseTitle, issuedAt, studentName }),
      filename: `opuslab-certificate-${certificateNumber}.pdf`,
    }
  }

  async getInstructorStudentReviews(instructorId: string, studentId: string) {
    const instructorObjectId = this.ensureObjectId(instructorId, "instructor_not_found")
    const studentObjectId = this.ensureObjectId(studentId, "student_not_found")
    const cohortIds = await this.getInstructorCohortIds(instructorObjectId)
    if (cohortIds.length === 0) return { reviews: [] }

    const reviews = await this.reviewModel
      .find({ cohort: { $in: cohortIds }, deletedAt: { $exists: false }, student: studentObjectId } as Record<string, unknown>)
      .sort({ requestedAt: -1 })
      .lean()
      .exec()

    return { reviews: await this.toReviewViewsWithCourseTitles(reviews) }
  }

  async getStudentCourseStatus(studentId: string, courseId: string) {
    const studentObjectId = this.ensureObjectId(studentId, "student_not_found")
    const courseObjectId = this.ensureObjectId(courseId, "course_not_found")
    const [eligibility, review] = await Promise.all([
      this.evaluateEligibility(studentObjectId, courseObjectId),
      this.reviewModel.findOne({ course: courseObjectId, deletedAt: { $exists: false }, student: studentObjectId } as Record<string, unknown>).exec(),
    ])

    return {
      ...eligibility,
      review: review ? this.toReviewView(review) : null,
      status: review?.status ?? (eligibility.eligible ? "eligible" : "not_eligible"),
    }
  }

  async listStudentCertificates(studentId: string) {
    const studentObjectId = this.ensureObjectId(studentId, "student_not_found")
    const reviews = await this.reviewModel
      .find({ deletedAt: { $exists: false }, student: studentObjectId } as Record<string, unknown>)
      .sort({ requestedAt: -1 })
      .lean()
      .exec()

    return { certificates: await this.toReviewViewsWithCourseTitles(reviews) }
  }

  async rejectReview(instructorId: string, reviewId: string, note?: string) {
    const instructorObjectId = this.ensureObjectId(instructorId, "instructor_not_found")
    const reviewObjectId = this.ensureObjectId(reviewId, "certification_review_not_found")
    const review = await this.reviewModel.findOne({ _id: reviewObjectId, deletedAt: { $exists: false } } as Record<string, unknown>).exec()
    if (!review) throw new NotFoundException({ code: "certification_review_not_found" })

    await this.assertInstructorCanReview(instructorObjectId, review)
    review.status = "rejected"
    review.reviewNote = note?.trim() || undefined
    review.reviewedAt = new Date()
    review.reviewedBy = instructorObjectId as any
    await review.save()
    return this.toReviewView(review)
  }

  async requestCertificate(studentId: string, courseId: string) {
    const studentObjectId = this.ensureObjectId(studentId, "student_not_found")
    const courseObjectId = this.ensureObjectId(courseId, "course_not_found")
    const eligibility = await this.evaluateEligibility(studentObjectId, courseObjectId)
    if (!eligibility.eligible) {
      throw new BadRequestException({ code: "certification_not_ready", payload: eligibility })
    }

    const existing = await this.reviewModel.findOne({ course: courseObjectId, deletedAt: { $exists: false }, student: studentObjectId } as Record<string, unknown>).exec()
    if (existing && existing.status !== "rejected") {
      return { eligibility, review: this.toReviewView(existing) }
    }

    const review = existing ?? new this.reviewModel()
    review.cohort = eligibility.cohortId ? (new Types.ObjectId(eligibility.cohortId) as any) : undefined
    review.course = courseObjectId as any
    review.prerequisites = eligibility as unknown as Record<string, unknown>
    review.requestedAt = new Date()
    review.reviewNote = undefined
    review.reviewedAt = undefined
    review.reviewedBy = undefined
    review.status = "ready_for_review"
    review.student = studentObjectId as any
    await review.save()

    void this.notifyInstructors(review, eligibility).catch(() => undefined)
    return { eligibility, review: this.toReviewView(review) }
  }

  private async assertInstructorCanReview(instructorId: Types.ObjectId, review: CertificationReview) {
    if (!review.cohort) {
      const courseId = new Types.ObjectId(String(review.course))
      const courseCohorts = await this.cohortModel.find({ course: courseId, deletedAt: { $exists: false } } as Record<string, unknown>).select("_id").lean().exec()
      const cohortIds = courseCohorts.map((item) => item._id as Types.ObjectId)
      const assignment = await this.cohortInstructorModel.exists({ cohort: { $in: cohortIds }, deletedAt: { $exists: false }, instructor: instructorId } as Record<string, unknown>)
      if (!assignment) throw new ForbiddenException({ code: "resource_access_forbidden" })
      return
    }

    const assignment = await this.cohortInstructorModel.exists({ cohort: review.cohort, deletedAt: { $exists: false }, instructor: instructorId } as Record<string, unknown>)
    if (!assignment) throw new ForbiddenException({ code: "resource_access_forbidden" })
  }

  private async buildPdf(input: { certificateNumber: string; courseTitle: string; issuedAt: Date; studentName: string }) {
    const pdf = await PDFDocument.create()
    const page = pdf.addPage([842, 595])
    const bold = await pdf.embedFont(StandardFonts.HelveticaBold)
    const regular = await pdf.embedFont(StandardFonts.Helvetica)
    const logo = await this.loadCertificateLogo(pdf)
    const issued = input.issuedAt.toLocaleDateString("fr-FR")

    page.drawRectangle({ color: rgb(0.03, 0.06, 0.18), height: 595, width: 842, x: 0, y: 0 })
    page.drawRectangle({ borderColor: rgb(0.12, 0.84, 0.98), borderWidth: 4, height: 515, width: 762, x: 40, y: 40 })
    page.drawRectangle({ borderColor: rgb(0.55, 0.23, 0.95), borderWidth: 1.8, height: 475, width: 722, x: 60, y: 60 })
    page.drawRectangle({ color: rgb(0.05, 0.12, 0.3), height: 210, opacity: 0.65, width: 682, x: 80, y: 255 })

    if (logo) {
      page.drawImage(logo, { height: 82, width: 82, x: 380, y: 480 })
    } else {
      page.drawCircle({ color: rgb(0.31, 0.14, 0.74), size: 42, x: 421, y: 522 })
      page.drawText("OL", { color: rgb(1, 1, 1), font: bold, size: 24, x: 404, y: 513 })
    }

    this.drawCenteredText(page, "CERTIFICAT DE REUSSITE", bold, 36, 420, 430, rgb(1, 1, 1))
    this.drawCenteredText(page, "Ce certificat est decerne a", regular, 17, 420, 375, rgb(0.78, 0.89, 1))
    this.drawCenteredText(page, input.studentName, bold, 29, 420, 337, rgb(0.22, 0.95, 1))
    this.drawCenteredText(page, "Pour avoir complete avec succes le cours", regular, 17, 420, 292, rgb(0.78, 0.89, 1))
    this.drawCenteredText(page, input.courseTitle, bold, 22, 420, 260, rgb(1, 1, 1))

    page.drawText(`Date d'emission: ${issued}`, { color: rgb(0.78, 0.89, 1), font: regular, size: 14, x: 120, y: 190 })
    page.drawText(`Numero: ${input.certificateNumber}`, { color: rgb(0.22, 0.95, 1), font: bold, size: 13, x: 120, y: 165 })
    page.drawText("Validation pedagogique effectuee par l'instructeur.", { color: rgb(0.78, 0.89, 1), font: regular, size: 13, x: 120, y: 120 })
    page.drawText("Signature Opus Lab", { color: rgb(1, 1, 1), font: bold, size: 17, x: 585, y: 115 })
    page.drawLine({ color: rgb(0.22, 0.95, 1), end: { x: 735, y: 145 }, start: { x: 580, y: 145 }, thickness: 1 })

    return Buffer.from(await pdf.save())
  }

  private drawCenteredText(page: PDFPage, text: string, font: PDFFont, size: number, centerX: number, y: number, color: RGB) {
    page.drawText(text, {
      color,
      font,
      size,
      x: centerX - font.widthOfTextAtSize(text, size) / 2,
      y,
    })
  }

  private async loadCertificateLogo(pdf: PDFDocument) {
    const candidates = [
      process.env.CERTIFICATE_LOGO_PATH,
      path.resolve(process.cwd(), "assets", "opus-lab-logo.png"),
      path.resolve(process.cwd(), "..", "learning-platform-client-v1", "apps", "app", "public", "images", "opus-lab-logo.png"),
    ].filter((candidate): candidate is string => Boolean(candidate))

    for (const candidate of candidates) {
      if (!existsSync(candidate)) continue
      return pdf.embedPng(await readFile(candidate))
    }

    return null
  }

  private async evaluateEligibility(studentId: Types.ObjectId, courseId: Types.ObjectId): Promise<Eligibility> {
    const course = await this.courseModel.findOne({ _id: courseId, deletedAt: { $exists: false } } as Record<string, unknown>).select("title").lean().exec()
    if (!course) throw new NotFoundException({ code: "course_not_found" })

    const modules = await this.moduleModel.find({ course: courseId, deletedAt: { $exists: false } } as Record<string, unknown>).select("_id").lean().exec()
    const moduleIds = modules.map((item) => item._id as Types.ObjectId)
    const lessons = await this.lessonModel.find({ deletedAt: { $exists: false }, module: { $in: moduleIds } } as Record<string, unknown>).select("_id").lean().exec()
    const lessonIds = lessons.map((item) => item._id as Types.ObjectId)

    const courseCohorts = await this.cohortModel.find({ course: courseId, deletedAt: { $exists: false } } as Record<string, unknown>).select("_id").lean().exec()
    const courseCohortIds = courseCohorts.map((item) => item._id as Types.ObjectId)
    const subscriptions = await this.subscriptionModel.find({ course: courseId, deletedAt: { $exists: false }, student: studentId } as Record<string, unknown>).select("_id").lean().exec()
    const subscriptionIds = subscriptions.map((item) => item._id as Types.ObjectId)
    const enrollments = await this.enrollmentModel
      .find({
        deletedAt: { $exists: false },
        student: studentId,
        $or: [{ cohort: { $in: courseCohortIds } }, { subscription: { $in: subscriptionIds } }],
      } as Record<string, unknown>)
      .select("cohort")
      .lean()
      .exec()
    const cohortIds = this.uniqueObjectIds(enrollments.map((item) => item.cohort as unknown as Types.ObjectId))

    const [completedLessonCount, quizQuestions, quizAnswers, followUps] = await Promise.all([
      this.lessonProgressModel.distinct("lesson", { course: courseId, lesson: { $in: lessonIds }, status: "completed", student: studentId } as Record<string, unknown>),
      this.quizQuestionModel.find({ deletedAt: { $exists: false }, lesson: { $in: lessonIds } } as Record<string, unknown>).select("_id").lean().exec(),
      this.quizAnswerModel.distinct("question", { course: courseId, lesson: { $in: lessonIds }, student: studentId } as Record<string, unknown>),
      this.followUpSessionModel.find({ cohort: { $in: cohortIds }, deletedAt: { $exists: false }, status: { $ne: "cancelled" } } as Record<string, unknown>).select("_id status").lean().exec(),
    ])

    const followUpIds = followUps.map((item) => item._id as Types.ObjectId)
    const presentFollowUps = followUpIds.length === 0 ? [] : await this.attendanceModel.distinct("followUpSession", { followUpSession: { $in: followUpIds }, status: "present", student: studentId } as Record<string, unknown>)
    const totalLessons = lessonIds.length
    const completedLessons = completedLessonCount.length
    const progressRate = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0
    const mandatoryQuestions = quizQuestions.length
    const answeredMandatoryQuestions = quizAnswers.length
    const followUpRequired = followUpIds.length > 0
    const followUpValidated = !followUpRequired || presentFollowUps.length >= followUpIds.length
    const quizCompleted = mandatoryQuestions === 0 || answeredMandatoryQuestions >= mandatoryQuestions
    const reasons: string[] = []

    if (cohortIds.length === 0) reasons.push("student_not_enrolled_in_course_cohort")
    if (totalLessons === 0) reasons.push("course_has_no_lessons")
    if (progressRate < 100) reasons.push("course_progress_not_complete")
    if (!quizCompleted) reasons.push("mandatory_quizzes_not_completed")
    if (!followUpValidated) reasons.push("follow_up_not_validated")

    return {
      cohortId: cohortIds[0] ? String(cohortIds[0]) : null,
      courseId: String(courseId),
      courseTitle: String((course as any).title ?? "Cours Opus Lab"),
      eligible: reasons.length === 0,
      followUp: {
        completedSessions: presentFollowUps.length,
        required: followUpRequired,
        totalSessions: followUpIds.length,
        validated: followUpValidated,
      },
      progress: { completedLessons, progressRate, totalLessons },
      quiz: { answeredMandatoryQuestions, completed: quizCompleted, mandatoryQuestions },
      reasons,
    }
  }

  private ensureObjectId(value: string, code: string) {
    if (!Types.ObjectId.isValid(value)) throw new BadRequestException({ code })
    return new Types.ObjectId(value)
  }

  private async getInstructorCohortIds(instructorId: Types.ObjectId) {
    const rows = await this.cohortInstructorModel.find({ deletedAt: { $exists: false }, instructor: instructorId } as Record<string, unknown>).select("cohort").lean().exec()
    return rows.map((item) => item.cohort as unknown as Types.ObjectId).filter(Boolean)
  }

  private makeCertificateNumber(review: CertificationReview) {
    const base = String((review as any)._id ?? new Types.ObjectId()).slice(-8).toUpperCase()
    return `OPUS-${new Date().getFullYear()}-${base}`
  }

  private async notifyInstructors(review: CertificationReview, eligibility: Eligibility) {
    if (!review.cohort) return
    const [student, instructors] = await Promise.all([
      this.userModel.findById(review.student).select("fullName email").lean().exec(),
      this.cohortInstructorModel
        .find({ cohort: review.cohort, deletedAt: { $exists: false } } as Record<string, unknown>)
        .populate("instructor", "fullName email")
        .lean()
        .exec(),
    ])

    await Promise.allSettled(
      instructors
        .map((row) => row.instructor as any)
        .filter((instructor) => instructor?.email)
        .map((instructor) =>
          this.emailService.sendCertificationReviewRequestedEmail({
            courseTitle: eligibility.courseTitle,
            email: instructor.email,
            fullName: instructor.fullName ?? "Instructor Opus Lab",
            studentEmail: (student as any)?.email ?? "",
            studentName: (student as any)?.fullName ?? "Etudiant",
          }),
        ),
    )
  }

  private async notifyStudentApproved(review: CertificationReview) {
    const [student, course] = await Promise.all([
      this.userModel.findById(review.student).select("fullName email").lean().exec(),
      this.courseModel.findById(review.course).select("title").lean().exec(),
    ])
    if (!(student as any)?.email) return
    await this.emailService.sendCertificateApprovedEmail({
      certificateNumber: review.certificateNumber ?? this.makeCertificateNumber(review),
      courseTitle: (course as any)?.title ?? "Cours Opus Lab",
      email: (student as any).email,
      fullName: (student as any).fullName ?? "Etudiant",
    })
  }


  private async toReviewViewsWithCourseTitles(reviews: any[]): Promise<ReviewView[]> {
    const courseIds = this.uniqueObjectIds(
      reviews
        .map((review) => review.course as Types.ObjectId)
        .filter(Boolean),
    )
    const courses = courseIds.length === 0
      ? []
      : await this.courseModel.find({ _id: { $in: courseIds } } as Record<string, unknown>).select("title").lean().exec()
    const titleByCourseId = new Map(courses.map((course) => [String(course._id), String((course as any).title ?? "Cours Opus Lab")]))

    return reviews.map((review) => this.toReviewView(review, titleByCourseId.get(String(review.course))))
  }
  private toReviewView(review: any, courseTitleOverride?: string): ReviewView {
    return {
      certificateNumber: review.certificateNumber,
      cohortId: review.cohort ? String(review.cohort?._id ?? review.cohort) : null,
      courseId: String(review.course?._id ?? review.course),
      courseTitle: courseTitleOverride ?? String(review.course?.title ?? "Cours Opus Lab"),
      createdAt: review.createdAt ?? null,
      issuedAt: review.issuedAt,
      prerequisites: review.prerequisites,
      requestedAt: review.requestedAt ?? null,
      reviewId: String(review._id),
      reviewedAt: review.reviewedAt,
      reviewNote: review.reviewNote,
      status: review.status,
      studentId: String((review.student as any)?._id ?? review.student),
    }
  }

  private uniqueObjectIds(ids: Types.ObjectId[]) {
    const seen = new Set<string>()
    return ids.filter((id) => {
      const key = String(id)
      if (!key || seen.has(key)) return false
      seen.add(key)
      return true
    })
  }
}


