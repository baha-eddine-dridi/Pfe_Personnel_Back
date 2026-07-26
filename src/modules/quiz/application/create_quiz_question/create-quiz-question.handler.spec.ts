import { Effect, Exit } from "effect"
import { Types } from "mongoose"

import { Lesson } from "../../../../domain/lesson/lesson"
import { QuizQuestionAddedEvent } from "../../../../domain/quiz/events/quiz.events"
import { QuizQuestion } from "../../../../domain/quiz/quiz-question"
import { CreateQuizQuestionCommand } from "./create-quiz-question.command"
import { CreateQuizQuestionHandler } from "./create-quiz-question.handler"

const lessonId = new Types.ObjectId().toString()

const createMockLesson = async (overrides: Record<string, any> = {}) => {
  return Effect.runPromise(
    Lesson.create({
      contentURL: "https://blob.azure.com/lesson",
      id: lessonId,
      moduleId: new Types.ObjectId().toString(),
      title: "Test Lesson",
      ...overrides,
    }),
  )
}

describe("CreateQuizQuestionHandler", () => {
  let handler: CreateQuizQuestionHandler
  let courseRepository: any
  let quizRepository: any

  beforeEach(() => {
    courseRepository = {
      findLessonById: jest.fn(),
      saveLesson: jest.fn().mockReturnValue(Effect.succeed(undefined)),
    }

    quizRepository = {
      saveQuestion: jest.fn().mockReturnValue(Effect.succeed(undefined)),
    }

    handler = new CreateQuizQuestionHandler(courseRepository, quizRepository)
  })

  describe("happy path", () => {
    it("should create a quiz question and update lesson stats", async () => {
      const lesson = await createMockLesson()
      courseRepository.findLessonById.mockReturnValue(Effect.succeed(lesson))

      const command = new CreateQuizQuestionCommand(
        lessonId,
        "What is 2+2?",
        ["3", "4", "5"],
        [1],
        10,
      )
      const effect = await handler.execute(command)
      const result = await Effect.runPromise(effect)

      expect(result).toHaveProperty("quizQuestionId")
      expect(result.lessonId).toBe(lessonId)
      expect(result.question).toBe("What is 2+2?")
      expect(quizRepository.saveQuestion).toHaveBeenCalledTimes(1)
      expect(courseRepository.saveLesson).toHaveBeenCalledTimes(1)
    })

    it("should increment lesson questionsCount and quizScore", async () => {
      const lesson = await createMockLesson({
        questionsCount: 2,
        quizScore: 20,
      })
      courseRepository.findLessonById.mockReturnValue(Effect.succeed(lesson))

      const command = new CreateQuizQuestionCommand(
        lessonId,
        "Question?",
        ["A", "B"],
        [0],
        15,
      )
      const effect = await handler.execute(command)
      await Effect.runPromise(effect)

      const savedLesson = courseRepository.saveLesson.mock.calls[0][0]
      const primitives = savedLesson.toPrimitives()
      expect(primitives.questionsCount).toBe(3)
      expect(primitives.quizScore).toBe(35)
    })
  })

  describe("domain events", () => {
    it("should emit QuizQuestionAddedEvent via aggregate markAsCreated()", async () => {
      const lesson = await createMockLesson()
      courseRepository.findLessonById.mockReturnValue(Effect.succeed(lesson))

      const command = new CreateQuizQuestionCommand(
        lessonId,
        "Question?",
        ["A", "B"],
        [0],
        10,
      )
      const effect = await handler.execute(command)
      await Effect.runPromise(effect)

      const savedQuestion = quizRepository.saveQuestion.mock.calls[0][0]
      const events = savedQuestion.domainEvents
      expect(events).toHaveLength(1)
      expect(events[0]).toBeInstanceOf(QuizQuestionAddedEvent)
      expect(events[0].lessonId).toBe(lessonId)
    })
  })

  describe("failure cases", () => {
    it("should fail when lesson does not exist", async () => {
      courseRepository.findLessonById.mockReturnValue(Effect.succeed(null))

      const command = new CreateQuizQuestionCommand(
        "nonexistent",
        "Question?",
        ["A"],
        [0],
        10,
      )
      const effect = await handler.execute(command)
      const exit = await Effect.runPromiseExit(effect)

      expect(Exit.isFailure(exit)).toBe(true)
      expect(quizRepository.saveQuestion).not.toHaveBeenCalled()
    })
  })
})
