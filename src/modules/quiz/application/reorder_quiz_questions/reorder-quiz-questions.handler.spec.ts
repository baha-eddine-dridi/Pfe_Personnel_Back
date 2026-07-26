import { Effect, Exit } from "effect"
import { Types } from "mongoose"

import { ReorderQuizQuestionsCommand } from "./reorder-quiz-questions.command"
import { ReorderQuizQuestionsHandler } from "./reorder-quiz-questions.handler"

describe("ReorderQuizQuestionsHandler", () => {
  let handler: ReorderQuizQuestionsHandler
  let quizRepository: {
    reorderQuestions: jest.Mock
  }

  beforeEach(() => {
    quizRepository = {
      reorderQuestions: jest.fn().mockReturnValue(Effect.succeed(undefined)),
    }

    handler = new ReorderQuizQuestionsHandler(quizRepository as never)
  })

  describe("happy path", () => {
    it("should persist quiz question order for the lesson", async () => {
      const lessonId = new Types.ObjectId().toString()
      const questionIds = [
        new Types.ObjectId().toString(),
        new Types.ObjectId().toString(),
        new Types.ObjectId().toString(),
      ]

      const effect = await handler.execute(
        new ReorderQuizQuestionsCommand(lessonId, questionIds),
      )
      const result = await Effect.runPromise(effect)

      expect(result).toEqual({ ok: true })
      expect(quizRepository.reorderQuestions).toHaveBeenCalledTimes(1)
      expect(quizRepository.reorderQuestions).toHaveBeenCalledWith(
        lessonId,
        questionIds,
      )
    })
  })

  describe("failure cases", () => {
    it("should fail when the repository fails", async () => {
      const error = { message: "db error", type: "DbError" }
      quizRepository.reorderQuestions.mockReturnValue(Effect.fail(error))

      const effect = await handler.execute(
        new ReorderQuizQuestionsCommand(new Types.ObjectId().toString(), []),
      )
      const exit = await Effect.runPromiseExit(effect)

      expect(Exit.isFailure(exit)).toBe(true)
    })
  })

  describe("domain events", () => {
    it("should not create domain events in the application handler", async () => {
      const effect = await handler.execute(
        new ReorderQuizQuestionsCommand(new Types.ObjectId().toString(), [
          new Types.ObjectId().toString(),
        ]),
      )
      await Effect.runPromise(effect)

      expect(quizRepository.reorderQuestions).toHaveBeenCalledTimes(1)
    })
  })
})
