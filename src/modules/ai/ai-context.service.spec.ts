import { ForbiddenException, NotFoundException } from "@nestjs/common"
import { Types } from "mongoose"

import { AiContextService } from "./ai-context.service"

const chain = (value: unknown) => ({
  lean: jest.fn().mockResolvedValue(value),
  sort: jest.fn().mockReturnThis(),
})

const model = () => ({
  find: jest.fn(),
  findById: jest.fn(),
  findOne: jest.fn(),
})

describe("AiContextService", () => {
  const userId = new Types.ObjectId().toString()
  const courseId = new Types.ObjectId()
  const moduleId = new Types.ObjectId()
  const lessonId = new Types.ObjectId().toString()
  const planId = new Types.ObjectId()

  let lessonModel: ReturnType<typeof model>
  let moduleModel: ReturnType<typeof model>
  let courseModel: ReturnType<typeof model>
  let subscriptionModel: ReturnType<typeof model>
  let planModel: ReturnType<typeof model>
  let enrollmentModel: ReturnType<typeof model>
  let lessonProgressModel: ReturnType<typeof model>
  let moduleProgressModel: ReturnType<typeof model>
  let service: AiContextService

  beforeEach(() => {
    lessonModel = model()
    moduleModel = model()
    courseModel = model()
    subscriptionModel = model()
    planModel = model()
    enrollmentModel = model()
    lessonProgressModel = model()
    moduleProgressModel = model()

    service = new AiContextService(
      lessonModel as any,
      moduleModel as any,
      courseModel as any,
      subscriptionModel as any,
      planModel as any,
      enrollmentModel as any,
      lessonProgressModel as any,
      moduleProgressModel as any,
    )
  })

  it("builds trusted lesson context with module lessons, progress and selected plan", async () => {
    lessonModel.findById.mockReturnValue(
      chain({
        _id: new Types.ObjectId(lessonId),
        contentURL: "https://blob/lesson.json",
        module: moduleId,
        title: "Variables",
      }),
    )
    moduleModel.findById.mockReturnValue(
      chain({ _id: moduleId, course: courseId, title: "Bases Python" }),
    )
    courseModel.findById.mockReturnValue(
      chain({ _id: courseId, title: "Python" }),
    )
    subscriptionModel.findOne.mockReturnValueOnce(
      chain({
        _id: new Types.ObjectId(),
        course: courseId,
        plan: planId,
        student: new Types.ObjectId(userId),
      }),
    )
    planModel.findById.mockReturnValue(
      chain({
        _id: planId,
        aiDailyCredits: 250,
        aiMaxOutputTokens: 1000,
        aiMonthlyCredits: 5000,
        aiQuestionsPerLesson: 30,
        code: "pro",
        name: "Pro",
        price: 180,
      }),
    )
    lessonProgressModel.findOne.mockReturnValue(
      chain({ completedQuestionsCount: 4, score: 80, status: "completed" }),
    )
    moduleProgressModel.findOne.mockReturnValue(
      chain({ completedLessonsCount: 2, score: 45, status: "in_progress" }),
    )
    lessonModel.find.mockReturnValue({
      sort: jest.fn().mockReturnValue(
        chain([
          {
            _id: new Types.ObjectId(lessonId),
            contentURL: "https://blob/lesson.json",
            title: "Variables",
          },
          {
            _id: new Types.ObjectId(),
            contentURL: "https://blob/types.json",
            title: "Types",
          },
        ]),
      ),
    })

    const result = await service.buildLessonContext(userId, lessonId)

    expect(result.allowed).toBe(true)
    expect(result.userId).toBe(userId)
    expect(result.courseId).toBe(courseId.toString())
    expect(result.moduleId).toBe(moduleId.toString())
    expect(result.lessonTitle).toBe("Variables")
    expect(result.lessonContentUrl).toBe("https://blob/lesson.json")
    expect(result.aiPlan).toMatchObject({
      aiDailyCredits: 250,
      aiMaxOutputTokens: 1000,
      aiMonthlyCredits: 5000,
      aiQuestionsPerLesson: 30,
      code: "pro",
    })
    expect(result.progress.lesson).toMatchObject({
      completedQuestionsCount: 4,
      score: 80,
      status: "completed",
    })
    expect(result.progress.module).toMatchObject({
      completedLessonsCount: 2,
      score: 45,
      status: "in_progress",
    })
    expect(result.moduleLessons).toHaveLength(2)
    expect(result.moduleLessons[0].isCurrentLesson).toBe(true)
  })

  it("falls back to normal AI plan when an old subscription has no plan", async () => {
    lessonModel.findById.mockReturnValue(
      chain({
        _id: new Types.ObjectId(lessonId),
        module: moduleId,
        title: "Variables",
      }),
    )
    moduleModel.findById.mockReturnValue(
      chain({ _id: moduleId, course: courseId, title: "Bases Python" }),
    )
    courseModel.findById.mockReturnValue(
      chain({ _id: courseId, title: "Python" }),
    )
    subscriptionModel.findOne.mockReturnValueOnce(
      chain({
        _id: new Types.ObjectId(),
        course: courseId,
        student: new Types.ObjectId(userId),
      }),
    )
    lessonProgressModel.findOne.mockReturnValue(chain(null))
    moduleProgressModel.findOne.mockReturnValue(chain(null))
    lessonModel.find.mockReturnValue({
      sort: jest.fn().mockReturnValue(chain([])),
    })

    const result = await service.buildLessonContext(userId, lessonId)

    expect(result.aiPlan).toMatchObject({
      aiDailyCredits: 50,
      aiMaxOutputTokens: 500,
      aiMonthlyCredits: 1000,
      aiQuestionsPerLesson: 10,
      code: "normal",
    })
    expect(planModel.findById).not.toHaveBeenCalled()
  })

  it("rejects lesson context when user has no course subscription", async () => {
    lessonModel.findById.mockReturnValue(
      chain({
        _id: new Types.ObjectId(lessonId),
        module: moduleId,
        title: "Variables",
      }),
    )
    moduleModel.findById.mockReturnValue(
      chain({ _id: moduleId, course: courseId, title: "Bases Python" }),
    )
    courseModel.findById.mockReturnValue(
      chain({ _id: courseId, title: "Python" }),
    )
    subscriptionModel.findOne.mockReturnValue(chain(null))
    enrollmentModel.findOne.mockReturnValue(chain(null))

    await expect(
      service.buildLessonContext(userId, lessonId),
    ).rejects.toBeInstanceOf(ForbiddenException)
  })

  it("throws not found when lesson does not exist", async () => {
    lessonModel.findById.mockReturnValue(chain(null))

    await expect(
      service.buildLessonContext(userId, lessonId),
    ).rejects.toBeInstanceOf(NotFoundException)
  })
})
