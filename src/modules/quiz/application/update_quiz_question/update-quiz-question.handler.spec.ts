import { Effect, Exit } from "effect"
import { Types } from "mongoose"

import { Lesson } from "../../../../domain/lesson/lesson"
import { QuizQuestionUpdatedEvent } from "../../../../domain/quiz/events/quiz.events"
import { QuizQuestion } from "../../../../domain/quiz/quiz-question"
import { UpdateQuizQuestionCommand } from "./update-quiz-question.command"
import { UpdateQuizQuestionHandler } from "./update-quiz-question.handler"

const lessonId = new Types.ObjectId().toString()
const questionId = new Types.ObjectId().toString()

const createMockQuestion = async (overrides: Record<string, any> = {}) => {
  return Effect.runPromise(
    QuizQuestion.create({
      id: questionId,
      idealOptions: [1],
      lessonId,
      options: ["A", "B", "C"],
      question: "Original question?",
      score: 10,
      ...overrides,
    }),
  )
}

const createMockLesson = async (overrides: Record<string, any> = {}) => {
  return Effect.runPromise(
    Lesson.create({
      contentURL: "https://blob.azure.com/lesson",
      id: lessonId,
      moduleId: new Types.ObjectId().toString(),
      questionsCount: 3,
      quizScore: 30,
      title: "Test Lesson",
      ...overrides,
    }),
  )
}

describe("UpdateQuizQuestionHandler", () => {
  let handler: UpdateQuizQuestionHandler
  let quizRepository: any
  let courseRepository: any

  beforeEach(() => {
    quizRepository = {
      findQuestionById: jest.fn(),
      saveQuestion: jest.fn().mockReturnValue(Effect.succeed(undefined)),
    }

    courseRepository = {
      findLessonById: jest.fn(),
      saveLesson: jest.fn().mockReturnValue(Effect.succeed(undefined)),
    }

    handler = new UpdateQuizQuestionHandler(quizRepository, courseRepository)
  })

  describe("happy path", () => {
    it("should update question text", async () => {
      const question = await createMockQuestion()
      quizRepository.findQuestionById.mockReturnValue(Effect.succeed(question))

      const command = new UpdateQuizQuestionCommand(questionId, "New question?")
      const effect = await handler.execute(command)
      await Effect.runPromise(effect)

      const savedQuestion = quizRepository.saveQuestion.mock.calls[0][0]
      expect(savedQuestion.toPrimitives().question).toBe("New question?")
    })

    it("should update score and sync lesson quizScore", async () => {
      const question = await createMockQuestion({ score: 10 })
      const lesson = await createMockLesson({ quizScore: 30 })
      quizRepository.findQuestionById.mockReturnValue(Effect.succeed(question))
      courseRepository.findLessonById.mockReturnValue(Effect.succeed(lesson))

      const command = new UpdateQuizQuestionCommand(
        questionId,
        undefined,
        undefined,
        undefined,
        25,
      )
      const effect = await handler.execute(command)
      await Effect.runPromise(effect)

      const savedLesson = courseRepository.saveLesson.mock.calls[0][0]
      expect(savedLesson.toPrimitives().quizScore).toBe(45) // 30 - 10 + 25
    })

    it("should not sync lesson when score is unchanged", async () => {
      const question = await createMockQuestion({ score: 10 })
      quizRepository.findQuestionById.mockReturnValue(Effect.succeed(question))

      const command = new UpdateQuizQuestionCommand(questionId, "Updated text")
      const effect = await handler.execute(command)
      await Effect.runPromise(effect)

      expect(courseRepository.findLessonById).not.toHaveBeenCalled()
      expect(courseRepository.saveLesson).not.toHaveBeenCalled()
    })
  })

  describe("domain events", () => {
    it("should emit QuizQuestionUpdatedEvent via aggregate update()", async () => {
      const question = await createMockQuestion()
      quizRepository.findQuestionById.mockReturnValue(Effect.succeed(question))

      const command = new UpdateQuizQuestionCommand(questionId, "Updated?")
      const effect = await handler.execute(command)
      await Effect.runPromise(effect)

      const savedQuestion = quizRepository.saveQuestion.mock.calls[0][0]
      const events = savedQuestion.domainEvents
      expect(events).toHaveLength(1)
      expect(events[0]).toBeInstanceOf(QuizQuestionUpdatedEvent)
      expect(events[0].quizQuestionId).toBe(questionId)
      expect(events[0].lessonId).toBe(lessonId)
    })
  })

  describe("failure cases", () => {
    it("should fail when quiz question does not exist", async () => {
      quizRepository.findQuestionById.mockReturnValue(Effect.succeed(null))

      const command = new UpdateQuizQuestionCommand("nonexistent", "Text")
      const effect = await handler.execute(command)
      const exit = await Effect.runPromiseExit(effect)

      expect(Exit.isFailure(exit)).toBe(true)
      expect(quizRepository.saveQuestion).not.toHaveBeenCalled()
    })
  })
})
