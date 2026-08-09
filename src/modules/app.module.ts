import KeyvRedis from "@keyv/redis"
import { CacheModule } from "@nestjs/cache-manager"
import {
  MiddlewareConsumer,
  Module,
  NestModule,
  RequestMethod,
} from "@nestjs/common"
import { ConfigModule } from "@nestjs/config"
import { APP_FILTER } from "@nestjs/core"
import { CqrsModule } from "@nestjs/cqrs"
import { MongooseModule } from "@nestjs/mongoose"

import { AllExceptionFilter } from "../common/all-exceptions.filter"
import { BankTransferModule } from "../infrastructure/bank_transfer/bank-transfer.module"
import { CohortModule } from "../infrastructure/cohort/cohort.module"
import { CourseModule } from "../infrastructure/course/course.module"
import { FollowUpSessionModule } from "../infrastructure/follow_up_session/follow-up-session.module"
import { ProgressModule } from "../infrastructure/progress/progress.module"
import { QuizModule } from "../infrastructure/quiz/quiz.module"
import { SubscriptionModule } from "../infrastructure/subscription/subscription.module"
import { UserModule } from "../infrastructure/user/user.module"
import { VoucherModule } from "../infrastructure/voucher/voucher.module"
import { VoucherRequestModule } from "../infrastructure/voucher_request/voucher-request.module"
import { WaitlistModule } from "../infrastructure/waitlist/waitlist.module"
import { JwtMiddleware } from "../middleware/jwt.middleware"
import { AccessModule } from "./access/access.module"
import { GetDashboardStatsModule } from "./admin/application/get_dashboard_stats/get-dashboard-stats.module"
import { AiModule } from "./ai/ai.module"
import { LoginModule } from "./auth/login/login.module"
import { GetCategoryModule } from "./category/application/get_category/get-category.module"
import { ListCategoriesModule } from "./category/application/list_categories/list-categories.module"
import { CertificationModule } from "./certification/certification.module"
import { GoogleCalendarModule } from "./google-calendar/google-calendar.module"
import { GamificationModule } from "./gamification/gamification.module"
import { HealthModule } from "./health/health.module"
import { InstructorAnalyticsModule } from "./instructor_analytics/instructor-analytics.module"
import { LearningRecommendationsModule } from "./learning_recommendations/learning-recommendations.module"
import { PlanModule } from "./plan/plan.module"
import { CompleteLessonModule } from "./progress/application/complete_lesson/complete-lesson.module"
import { GetProgressModule } from "./progress/application/get_progress/get-progress.module"
import { StartLessonModule } from "./progress/application/start_lesson/start-lesson.module"
import { SubmitQuizAnswerModule } from "./progress/application/submit_quiz_answer/submit-quiz-answer.module"
import { UploadModule } from "./upload/upload.module"
import { WellbeingModule } from "./wellbeing/wellbeing.module"
import { RequestVoucherModule } from "./voucher_request/application/request_voucher/request-voucher.module"

const config = ConfigModule.forRoot()

const connectionString = process.env.MONGODB_URL as string
const mongodb = MongooseModule.forRoot(connectionString)

const cqrs = CqrsModule.forRoot()

const keyvRedis = new KeyvRedis(process.env.REDIS_URL)
const cache = CacheModule.registerAsync({
  isGlobal: true,
  useFactory: async () => ({
    stores: [keyvRedis],
  }),
})

@Module({
  controllers: [],
  imports: [
    config,
    mongodb,
    cqrs,
    cache,
    AccessModule,
    LoginModule,
    CohortModule,
    CourseModule,
    SubscriptionModule,
    VoucherModule,
    VoucherRequestModule,
    BankTransferModule,
    CertificationModule,
    RequestVoucherModule,
    ProgressModule,
    UserModule,
    QuizModule,
    WaitlistModule,
    FollowUpSessionModule,
    GoogleCalendarModule,
    GamificationModule,
    HealthModule,
    UploadModule,
    GetDashboardStatsModule,
    StartLessonModule,
    CompleteLessonModule,
    SubmitQuizAnswerModule,
    GetProgressModule,
    GetCategoryModule,
    ListCategoriesModule,
    AiModule,
    PlanModule,
    WellbeingModule,
    InstructorAnalyticsModule,
    LearningRecommendationsModule,
  ],
  providers: [
    {
      provide: APP_FILTER,
      useClass: AllExceptionFilter,
    },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer
      .apply(JwtMiddleware)
      .exclude(
        { method: RequestMethod.POST, path: "auth/google/callback" },
        { method: RequestMethod.POST, path: "auth/refresh-tokens" },
        // Public catalog routes
        { method: RequestMethod.GET, path: "categories" },
        { method: RequestMethod.GET, path: "health" },
        { method: RequestMethod.GET, path: "categories/:categoryId" },
        { method: RequestMethod.GET, path: "courses" },
        { method: RequestMethod.GET, path: "courses/:courseId" },
        { method: RequestMethod.GET, path: "courses/:courseId/modules" },
        { method: RequestMethod.GET, path: "courses/:courseId/lessons" },
        { method: RequestMethod.GET, path: "courses/:courseId/landing-page" },
        { method: RequestMethod.GET, path: "plans" },
        { method: RequestMethod.GET, path: "modules/:moduleId" },
        { method: RequestMethod.GET, path: "modules/:moduleId/lessons" },
      )
      .forRoutes({ method: RequestMethod.ALL, path: "*" })
  }
}




